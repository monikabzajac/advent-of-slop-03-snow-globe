import '@fontsource/cinzel/600.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildCity } from './city';
import { buildBase, buildGlass } from './globe';
import { Magic } from './magic';
import { Snow } from './snow';
import { buildTerrain } from './terrain';
import { backgroundTexture } from './textures';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');
const preview = location.hash.includes('preview');
const close = location.hash.includes('close');
if (preview) document.body.classList.add('preview');

// --- renderer -------------------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: preview });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
app.append(renderer.domElement);

const scene = new THREE.Scene();
const bg = backgroundTexture(`${import.meta.env.BASE_URL}textures/panorama.jpg`);
scene.background = bg;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

// --- lights ---------------------------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight('#c4dcff', '#3d2a1f', 0.55));
const key = new THREE.DirectionalLight('#ffe4c4', 2.3);
key.position.set(-2.2, 3.4, 2.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -1.2;
key.shadow.camera.right = 1.2;
key.shadow.camera.top = 1.2;
key.shadow.camera.bottom = -1.2;
key.shadow.camera.near = 1;
key.shadow.camera.far = 8;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.004;
scene.add(key);
const rim = new THREE.DirectionalLight('#8fb4ff', 1.3);
rim.position.set(2.5, 1.6, -2.5);
scene.add(rim);

// --- the globe ------------------------------------------------------------------------------------------
const globe = new THREE.Group();
scene.add(globe);
globe.add(buildBase());
globe.add(buildTerrain());
const city = buildCity();
globe.add(city.group);
if (import.meta.env.DEV) Object.assign(window, { __scene: scene, __city: city, __globe: globe });
const snow = new Snow();
globe.add(snow.points);
const magic = new Magic();
globe.add(magic.points);
const glass = buildGlass();
globe.add(glass);

// --- post -----------------------------------------------------------------------------------------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.45, 1.6);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // crop the background like CSS background-size: cover
  const img = 1600 / 1000;
  if (camera.aspect > img) bg.repeat.set(1, img / camera.aspect);
  else bg.repeat.set(camera.aspect / img, 1);
  bg.offset.set((1 - bg.repeat.x) / 2, (1 - bg.repeat.y) / 2);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  snow.setScale((h * renderer.getPixelRatio()) / (2 * tan));
  magic.setScale((h * renderer.getPixelRatio()) / (2 * tan));
}
window.addEventListener('resize', resize);
resize();

// --- shaking --------------------------------------------------------------------------------------------
// The globe hangs on a soft spring. Dragging pulls it; letting go lets it wobble back. The snow feels the
// globe's acceleration, so a hard flick stirs it up.
const off = new THREE.Vector2();
const offVel = new THREE.Vector2();
const target = new THREE.Vector2();
const prevVel = new THREE.Vector3();
const acc = new THREE.Vector3();
const vel = new THREE.Vector3();
const invQ = new THREE.Quaternion();
const dragStart = new THREE.Vector2();
let dragging = false;
let scripted = 0;
let lastInteraction = performance.now();

const hint = document.querySelector<HTMLElement>('.hint');
const touched = (): void => {
  lastInteraction = performance.now();
  hint?.classList.remove('nudge');
};

const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragStart.set(e.clientX, e.clientY);
  canvas.setPointerCapture(e.pointerId);
  document.body.classList.add('grabbing');
  touched();
});
// fairy dust follows the pointer across the glass
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dustVel = new THREE.Vector3();
canvas.addEventListener('pointermove', (e) => {
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObject(glass, false)[0];
  if (hit) {
    const local = globe.worldToLocal(hit.point.clone()).multiplyScalar(0.94);
    dustVel.copy(local).multiplyScalar(-0.08);
    magic.emit(local, dragging ? 1 : 2, dustVel, 0.09, 1.4);
  }
  if (!dragging) return;
  const s = 2.6 / window.innerHeight;
  target.set((e.clientX - dragStart.x) * s, -(e.clientY - dragStart.y) * s);
  if (target.length() > 0.38) target.setLength(0.38);
});
const release = (): void => {
  dragging = false;
  target.set(0, 0);
  document.body.classList.remove('grabbing');
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

function shake(seconds = 1.1): void {
  scripted = seconds;
  touched();
}

// Phones: shake the phone, shake the globe. iOS asks for permission first, on a tap.
let motionAsked = false;
function askMotion(): void {
  if (motionAsked) return;
  motionAsked = true;
  const DM = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (DM?.requestPermission) void DM.requestPermission().catch(() => undefined);
}
window.addEventListener('devicemotion', (e) => {
  const a = e.acceleration;
  if (!a || a.x === null || a.y === null) return;
  const m = Math.hypot(a.x, a.y, a.z ?? 0);
  if (m > 9) {
    offVel.x += THREE.MathUtils.clamp(-a.x * 0.12, -1.5, 1.5);
    offVel.y += THREE.MathUtils.clamp(-a.y * 0.12, -1.5, 1.5);
    touched();
  }
});

document.querySelector('#shake')?.addEventListener('click', () => {
  askMotion();
  shake();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.key === 's') {
    e.preventDefault();
    shake();
  }
});

// --- loop -----------------------------------------------------------------------------------------------
const clock = new THREE.Clock();
let t = 0;
let sinceBurst = 0;
let sinceAmbient = 0;
const domePos = new THREE.Vector3();
const up = new THREE.Vector3();
const domeAt = (): void => {
  city.dome.getWorldPosition(domePos);
  globe.worldToLocal(domePos);
  domePos.y += 0.03;
};

function step(dt: number): void {
  t += dt;
  if (scripted > 0) {
    scripted -= dt;
    const k = Math.min(1, scripted * 2);
    target.set(Math.sin(t * 21) * 0.24 * k, Math.sin(t * 15 + 1) * 0.1 * k);
    if (scripted <= 0) target.set(0, 0);
  }
  // spring
  const kSpring = dragging ? 140 : 90;
  const damp = dragging ? 18 : 6.5;
  offVel.x += ((target.x - off.x) * kSpring - offVel.x * damp) * dt;
  offVel.y += ((target.y - off.y) * kSpring - offVel.y * damp) * dt;
  off.x += offVel.x * dt;
  off.y += offVel.y * dt;
  globe.position.set(off.x, off.y, 0);
  globe.rotation.z = -off.x * 0.45;
  globe.rotation.x = -off.y * 0.25;

  vel.set(offVel.x, offVel.y, 0);
  acc.copy(vel).sub(prevVel).divideScalar(Math.max(dt, 1e-4));
  prevVel.copy(vel);
  invQ.copy(globe.quaternion).invert();
  acc.applyQuaternion(invQ);

  snow.update(dt, t, acc);
  city.update(t, dt);

  // the Dominanta's golden dome: a puff of fairy dust now and then, a burst when the globe is shaken
  sinceBurst += dt;
  sinceAmbient += dt;
  if (acc.length() > 18 && sinceBurst > 0.25) {
    sinceBurst = 0;
    domeAt();
    magic.emit(domePos, 26, up.set(0, 0.32, 0), 0.55, 2.2);
  } else if (sinceAmbient > 2.6) {
    sinceAmbient = 0;
    domeAt();
    magic.emit(domePos, 5, up.set(0, 0.12, 0), 0.08, 3.2);
  }
  magic.update(dt, t);
}

function frame(): void {
  const dt = Math.min(clock.getDelta(), 1 / 30);
  // two half steps keep the snow calm on slow frames
  step(dt / 2);
  step(dt / 2);

  // the camera drifts slowly around, as if someone were turning the globe on a shelf
  const yaw = Math.sin(t * 0.09) * 0.42;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(1.45 / tan, 1.22 / (tan * camera.aspect)) * (close ? 0.42 : 1);
  camera.position.set(Math.sin(yaw) * dist, 0.95 + Math.sin(t * 0.07) * 0.08, Math.cos(yaw) * dist);
  camera.lookAt(0, close ? -0.35 : -0.02, 0);

  if (!preview && performance.now() - lastInteraction > 25000 && snow.airborne < 0.05) hint?.classList.add('nudge');

  composer.render();
  requestAnimationFrame(frame);
}

// Start with the snow already falling, as if someone had just put it down.
for (let i = 0; i < 90; i++) step(1 / 60);
if (preview) for (let i = 0; i < 60; i++) step(1 / 60);
requestAnimationFrame(frame);
