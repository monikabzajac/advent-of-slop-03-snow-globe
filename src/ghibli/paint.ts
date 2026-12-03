// The "painted" look: the scene is rendered to a texture, then a Kuwahara filter flattens it into brush-like
// patches of colour, ink lines are drawn where depth or surface direction jumps, and a soft grade warms it up.
import * as THREE from 'three';

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const frag = /* glsl */ `
  #define R 3
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec2 uTexel;
  uniform float uNear;
  uniform float uFar;
  uniform float uLine;
  varying vec2 vUv;

  float lin(float d) {
    float z = d * 2.0 - 1.0;
    return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
  }

  void main() {
    // Kuwahara: four overlapping quadrants, keep the mean of the calmest one
    vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
    vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
    for (int j = -R; j <= R; j++) {
      for (int i = -R; i <= R; i++) {
        vec3 c = texture2D(tColor, vUv + vec2(float(i), float(j)) * uTexel).rgb;
        c = c / (1.0 + c); // compress the bright lights so they do not dominate the variance
        vec3 c2 = c * c;
        if (i <= 0 && j <= 0) { m0 += c; s0 += c2; }
        if (i >= 0 && j <= 0) { m1 += c; s1 += c2; }
        if (i <= 0 && j >= 0) { m2 += c; s2 += c2; }
        if (i >= 0 && j >= 0) { m3 += c; s3 += c2; }
      }
    }
    float n = float((R + 1) * (R + 1));
    m0 /= n; m1 /= n; m2 /= n; m3 /= n;
    float v0 = dot(s0 / n - m0 * m0, vec3(1.0));
    float v1 = dot(s1 / n - m1 * m1, vec3(1.0));
    float v2 = dot(s2 / n - m2 * m2, vec3(1.0));
    float v3 = dot(s3 / n - m3 * m3, vec3(1.0));
    vec3 col = m0; float best = v0;
    if (v1 < best) { best = v1; col = m1; }
    if (v2 < best) { best = v2; col = m2; }
    if (v3 < best) { best = v3; col = m3; }
    col = col / max(vec3(1e-4), 1.0 - col); // undo the compression

    // ink lines from depth and normal discontinuities
    vec2 o = uTexel * uLine;
    float dC = texture2D(tDepth, vUv).r;
    float zC = lin(dC);
    float edge = 0.0;
    vec3 nC = texture2D(tNormal, vUv).xyz * 2.0 - 1.0;
    vec2 offs[4];
    offs[0] = vec2(o.x, 0.0); offs[1] = vec2(-o.x, 0.0); offs[2] = vec2(0.0, o.y); offs[3] = vec2(0.0, -o.y);
    for (int k = 0; k < 4; k++) {
      float d = texture2D(tDepth, vUv + offs[k]).r;
      float z = lin(d);
      edge = max(edge, smoothstep(0.012, 0.03, (z - zC) / zC));
      if (d < 1.0 && dC < 1.0) {
        vec3 nn = texture2D(tNormal, vUv + offs[k]).xyz * 2.0 - 1.0;
        edge = max(edge, smoothstep(0.35, 0.6, 1.0 - dot(nn, nC)) * 0.8);
      }
    }
    vec3 ink = vec3(0.16, 0.1, 0.16);
    col = mix(col, ink * (0.4 + col * 0.6), edge * 0.85);

    // grade: a touch more saturation, lavender in the shadows, warm in the lights
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(l), col, 1.12);
    col += vec3(0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.35, l));
    col *= mix(vec3(1.0), vec3(1.04, 1.0, 0.95), smoothstep(0.3, 1.0, l));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Painter {
  readonly sceneTarget: THREE.WebGLRenderTarget;
  readonly normalTarget: THREE.WebGLRenderTarget;
  private readonly quad: THREE.Mesh;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: THREE.ShaderMaterial;
  private readonly normalMat = new THREE.MeshNormalMaterial();
  private readonly depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });

  constructor() {
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.sceneTarget.depthTexture = new THREE.DepthTexture(1, 1);
    this.normalTarget = new THREE.WebGLRenderTarget(1, 1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        tColor: { value: this.sceneTarget.texture },
        tDepth: { value: this.sceneTarget.depthTexture },
        tNormal: { value: this.normalTarget.texture },
        uTexel: { value: new THREE.Vector2() },
        uNear: { value: 0.1 },
        uFar: { value: 50 },
        uLine: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  setSize(w: number, h: number, pixelRatio: number): void {
    const W = Math.round(w * pixelRatio);
    const H = Math.round(h * pixelRatio);
    this.sceneTarget.setSize(W, H);
    this.normalTarget.setSize(W, H);
    this.material.uniforms.uTexel!.value.set(1 / W, 1 / H);
    this.material.uniforms.uLine!.value = Math.max(1, pixelRatio * 0.9);
  }

  /** Painted scene (layer 0) to the screen, then the overlay (layer 1: snow, glass) on top with proper depth. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.material.uniforms.uNear!.value = camera.near;
    this.material.uniforms.uFar!.value = camera.far;
    const bg = scene.background;
    // layer 2: soft see-through things (the blob shadow) that are painted but must not make ink lines
    camera.layers.set(0);
    camera.layers.enable(2);

    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(scene, camera);
    camera.layers.set(0);

    scene.background = null;
    scene.overrideMaterial = this.normalMat;
    renderer.setRenderTarget(this.normalTarget);
    renderer.setClearColor(0x8080ff, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setClearColor(0x000000, 0);

    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    renderer.render(this.quadScene, this.quadCam);

    // fill the depth buffer again, then draw the overlay against it
    renderer.autoClear = false;
    renderer.clearDepth();
    scene.overrideMaterial = this.depthOnly;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
    renderer.autoClear = true;
    scene.background = bg;
  }
}
