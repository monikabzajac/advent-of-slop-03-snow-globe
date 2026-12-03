// Snow inside the globe. Flakes live in the globe's own space: they lag behind when the globe is shaken,
// swirl while the water is stirred, sink slowly and settle on the ground until the next shake.
import * as THREE from 'three';
import { DISC_R, groundY } from './terrain';

const N = 1700;
const R_IN = 0.955;

const vert = /* glsl */ `
  attribute float aSize;
  attribute float aSettled;
  uniform float uScale;
  varying float vSettled;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z;
    vSettled = aSettled;
  }
`;
const frag = /* glsl */ `
  varying float vSettled;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.12, d);
    vec3 col = mix(vec3(1.0), vec3(0.9, 0.94, 1.0), vSettled);
    gl_FragColor = vec4(col, a * mix(0.95, 0.75, vSettled));
  }
`;

export class Snow {
  readonly points: THREE.Points;
  private readonly pos = new Float32Array(N * 3);
  private readonly vel = new Float32Array(N * 3);
  private readonly drag = new Float32Array(N);
  private readonly phase = new Float32Array(N);
  private readonly settled = new Float32Array(N);
  private readonly material: THREE.ShaderMaterial;
  private energy = 0;

  constructor() {
    const size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = Math.random();
      size[i] = 0.007 + s * s * 0.016;
      this.drag[i] = 2.2 + (1 - s) * 2.6; // big flakes sink a little faster
      this.phase[i] = Math.random() * 100;
      this.scatter(i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aSettled', new THREE.BufferAttribute(this.settled, 1).setUsage(THREE.DynamicDrawUsage));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uScale: { value: 500 } },
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.renderOrder = 2;
    this.energy = 0.8;
  }

  /** Put flake i somewhere random in the water, drifting. */
  private scatter(i: number): void {
    for (;;) {
      const x = (Math.random() * 2 - 1) * R_IN;
      const y = (Math.random() * 2 - 1) * R_IN;
      const z = (Math.random() * 2 - 1) * R_IN;
      if (x * x + y * y + z * z > R_IN * R_IN || y < groundY(x, z) + 0.05) continue;
      this.pos.set([x, y, z], i * 3);
      this.vel.set([(Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1], i * 3);
      this.settled[i] = 0;
      return;
    }
  }

  setScale(pixelsPerUnitAtOne: number): void {
    this.material.uniforms.uScale!.value = pixelsPerUnitAtOne;
  }

  get airborne(): number {
    let n = 0;
    for (let i = 0; i < N; i++) if (this.settled[i] === 0) n++;
    return n / N;
  }

  /**
   * @param acc acceleration of the globe, in its own frame (world units / s²)
   */
  update(dt: number, t: number, acc: THREE.Vector3): void {
    const p = this.pos;
    const v = this.vel;
    const a = acc.length();
    this.energy = Math.min(3, this.energy * Math.exp(-0.32 * dt) + a * dt * 0.05);
    const e = this.energy + 0.06;
    const lift = Math.min(1, Math.max(0, (a - 3) / 30)) * Math.min(1, dt * 9);
    const ix = -acc.x * 0.03;
    const iy = -acc.y * 0.03;
    const iz = -acc.z * 0.03;

    for (let i = 0; i < N; i++) {
      const k = i * 3;
      let x = p[k]!;
      let y = p[k + 1]!;
      let z = p[k + 2]!;
      if (this.settled[i] === 1) {
        if (lift === 0 || Math.random() > lift) continue;
        this.settled[i] = 0;
        const m = 0.25 + Math.random() * Math.min(1.2, a / 25);
        v[k] = (Math.random() - 0.5) * m + ix * 3;
        v[k + 1] = m * (0.6 + Math.random());
        v[k + 2] = (Math.random() - 0.5) * m + iz * 3;
      }
      const ph = this.phase[i]!;
      // stirred water: a cheap swirling field plus a slow vortex around the axis
      const tx = Math.sin(1.7 * y + 2.1 * z + t * 0.9 + ph);
      const ty = Math.sin(1.9 * z + 1.3 * x + t * 1.1 + ph * 1.3) * 0.6;
      const tz = Math.sin(2.3 * x + 1.7 * y + t * 0.8 + ph * 0.7);
      const sw = e * 0.9;
      const vort = this.energy * 0.35;
      const d = this.drag[i]!;
      let vx = v[k]! + (ix + tx * sw - z * vort) * dt;
      let vy = v[k + 1]! + (iy + ty * sw - 0.32) * dt;
      let vz = v[k + 2]! + (iz + tz * sw + x * vort) * dt;
      const f = Math.exp(-d * dt);
      vx *= f;
      vy *= f;
      vz *= f;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;
      // glass
      const len = Math.sqrt(x * x + y * y + z * z);
      if (len > R_IN) {
        const nx = x / len;
        const ny = y / len;
        const nz = z / len;
        x = nx * R_IN;
        y = ny * R_IN;
        z = nz * R_IN;
        const vn = vx * nx + vy * ny + vz * nz;
        if (vn > 0) {
          vx -= nx * vn * 1.4;
          vy -= ny * vn * 1.4;
          vz -= nz * vn * 1.4;
        }
      }
      // ground
      const rr = Math.hypot(x, z);
      const gx = rr > DISC_R ? (x * DISC_R) / rr : x;
      const gz = rr > DISC_R ? (z * DISC_R) / rr : z;
      const gy = groundY(gx, gz) + 0.004;
      if (y < gy) {
        y = gy;
        if (vx * vx + vy * vy + vz * vz < 0.09) {
          this.settled[i] = 1;
          vx = vy = vz = 0;
        } else {
          vy = Math.abs(vy) * 0.35;
        }
      }
      p[k] = x;
      p[k + 1] = y;
      p[k + 2] = z;
      v[k] = vx;
      v[k + 1] = vy;
      v[k + 2] = vz;
    }
    const g = this.points.geometry;
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aSettled as THREE.BufferAttribute).needsUpdate = true;
  }
}
