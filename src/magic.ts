// Fairy dust: short-lived golden sparkles. They follow a finger or the mouse across the glass, burst out of the
// Dominanta's golden dome when the globe is shaken, and now and then drift up from it on their own.
import * as THREE from 'three';

const N = 700;

const vert = /* glsl */ `
  attribute float aLife;
  attribute float aSeed;
  uniform float uScale;
  uniform float uTime;
  varying float vLife;
  varying float vSeed;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float grow = smoothstep(0.0, 0.15, aLife) * smoothstep(1.0, 0.7, aLife);
    gl_PointSize = (0.012 + aSeed * 0.018) * grow * uScale / -mv.z;
    vLife = aLife;
    vSeed = aSeed;
  }
`;
const frag = /* glsl */ `
  uniform float uTime;
  varying float vLife;
  varying float vSeed;
  void main() {
    if (vLife <= 0.0 || vLife >= 1.0) discard;
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float a = uTime * (vSeed - 0.5) * 4.0 + vSeed * 6.0;
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    float r = length(p);
    float g = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.0) + exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.0);
    float core = exp(-r * r * 22.0);
    float flicker = 0.6 + 0.8 * pow(max(0.0, sin(uTime * 9.0 + vSeed * 80.0)), 6.0);
    vec3 warm = mix(vec3(1.0, 0.72, 0.32), vec3(1.0, 0.95, 0.8), vSeed);
    float fade = 1.0 - smoothstep(0.55, 1.0, vLife);
    gl_FragColor = vec4(warm * (1.5 + 2.5 * flicker) * (g * 0.8 + core) * fade, 1.0);
  }
`;

export class Magic {
  readonly points: THREE.Points;
  private readonly pos = new Float32Array(N * 3);
  private readonly vel = new Float32Array(N * 3);
  private readonly life = new Float32Array(N);
  private readonly span = new Float32Array(N);
  private readonly material: THREE.ShaderMaterial;
  private next = 0;

  constructor() {
    const seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      seed[i] = Math.random();
      this.life[i] = 1;
      this.span[i] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uScale: { value: 500 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.renderOrder = 3;
  }

  setScale(pixelsPerUnitAtOne: number): void {
    this.material.uniforms.uScale!.value = pixelsPerUnitAtOne;
  }

  /** Spawn `count` sparkles at `at` (globe space), moving at about `vel` with some scatter. */
  emit(at: THREE.Vector3, count: number, vel: THREE.Vector3, scatter: number, seconds = 1.6): void {
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (this.next + 1) % N;
      this.pos.set([at.x + (Math.random() - 0.5) * 0.02, at.y + (Math.random() - 0.5) * 0.02, at.z + (Math.random() - 0.5) * 0.02], i * 3);
      this.vel.set(
        [vel.x + (Math.random() - 0.5) * scatter, vel.y + (Math.random() - 0.5) * scatter, vel.z + (Math.random() - 0.5) * scatter],
        i * 3,
      );
      this.life[i] = 0.001;
      this.span[i] = seconds * (0.6 + Math.random() * 0.8);
    }
  }

  update(dt: number, t: number): void {
    this.material.uniforms.uTime!.value = t;
    const p = this.pos;
    const v = this.vel;
    const f = Math.exp(-1.6 * dt);
    for (let i = 0; i < N; i++) {
      const l = this.life[i]!;
      if (l >= 1) continue;
      const k = i * 3;
      // they float: a little lift, a lazy curl
      v[k] = v[k]! * f + Math.sin(t * 2 + i) * 0.04 * dt;
      v[k + 1] = v[k + 1]! * f + 0.05 * dt;
      v[k + 2] = v[k + 2]! * f + Math.cos(t * 2.3 + i) * 0.04 * dt;
      p[k] = p[k]! + v[k]! * dt;
      p[k + 1] = p[k + 1]! + v[k + 1]! * dt;
      p[k + 2] = p[k + 2]! + v[k + 2]! * dt;
      const len = Math.hypot(p[k]!, p[k + 1]!, p[k + 2]!);
      if (len > 0.95) {
        p[k] = (p[k]! * 0.95) / len;
        p[k + 1] = (p[k + 1]! * 0.95) / len;
        p[k + 2] = (p[k + 2]! * 0.95) / len;
      }
      this.life[i] = Math.min(1, l + dt / this.span[i]!);
    }
    const g = this.points.geometry;
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
  }
}
