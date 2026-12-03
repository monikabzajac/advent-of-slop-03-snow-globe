// Snow falling outside the globe too: soft flakes drifting down in front of the painted night, a few of them
// twinkling. Everything moves in the shader, so it costs nothing on the CPU.
import * as THREE from 'three';

const vert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vTw;
  varying float vFar;
  void main() {
    vec3 p = position;
    float speed = 0.12 + aSeed * 0.16;
    p.y = mod(p.y - uTime * speed + 2.2, 5.4) - 2.2;
    p.x += sin(uTime * (0.4 + aSeed * 0.5) + aSeed * 40.0) * 0.12;
    p.z += cos(uTime * (0.3 + aSeed * 0.4) + aSeed * 17.0) * 0.06;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (0.022 + aSeed * 0.032) * uScale / -mv.z;
    vTw = pow(max(0.0, sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 90.0)), 12.0);
    vFar = smoothstep(5.0, 10.0, -mv.z);
  }
`;
const frag = /* glsl */ `
  varying float vTw;
  varying float vFar;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    float a = smoothstep(1.0, 0.35, r);
    float star = (exp(-abs(p.x) * 10.0) * exp(-abs(p.y) * 1.8) + exp(-abs(p.y) * 10.0) * exp(-abs(p.x) * 1.8)) * vTw;
    vec3 col = mix(vec3(0.9, 0.94, 1.0), vec3(1.0, 0.95, 0.8), vTw);
    float alpha = max(a * mix(0.85, 0.5, vFar), star);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export class OuterSnow {
  readonly points: THREE.Points;
  private readonly material: THREE.ShaderMaterial;

  constructor(n = 1300) {
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      // mostly behind the globe, a few drifting in front of it
      const front = Math.random() < 0.12;
      pos[i * 3] = (Math.random() * 2 - 1) * (front ? 2.4 : 4.6);
      pos[i * 3 + 1] = Math.random() * 5.4 - 2.2;
      pos[i * 3 + 2] = front ? 1.3 + Math.random() * 1.6 : -1.3 - Math.random() * 3.5;
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uTime: { value: 0 }, uScale: { value: 500 } },
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
  }

  setScale(pixelsPerUnitAtOne: number): void {
    this.material.uniforms.uScale!.value = pixelsPerUnitAtOne;
  }

  update(t: number): void {
    this.material.uniforms.uTime!.value = t;
  }
}
