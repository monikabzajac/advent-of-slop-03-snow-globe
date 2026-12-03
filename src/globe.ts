// The glass, the turned walnut base with its brass rings, and the plaque.
import * as THREE from 'three';
import { blobTexture, plaqueTexture, woodTexture } from './textures';

export function buildGlass(): THREE.Mesh {
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      metalness: 0,
      roughness: 0.02,
      transmission: 1,
      thickness: 0.06,
      ior: 1.45,
      specularIntensity: 0.7,
      envMapIntensity: 0.3,
      depthWrite: false,
    }),
  );
  glass.renderOrder = 1;
  return glass;
}

export function buildBase(opts: { wood?: THREE.Texture; plaque?: THREE.Texture; brass?: string } = {}): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    [0.0, -1.1],
    [0.98, -1.1],
    [1.04, -1.085],
    [1.06, -1.05],
    [1.05, -1.0],
    [1.0, -0.975],
    [0.965, -0.94],
    [0.96, -0.9],
    [0.96, -0.62],
    [0.965, -0.6],
    [0.95, -0.57],
    [0.92, -0.54],
    [0.9, -0.51],
    [0.86, -0.6],
    [0.0, -0.6],
  ].map(([r, y]) => new THREE.Vector2(r!, y!));
  const wood = opts.wood ?? woodTexture();
  if (!opts.wood) wood.repeat.set(2, 1);
  const base = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 160),
    new THREE.MeshPhysicalMaterial({
      map: wood,
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.1,
    }),
  );
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const brass = new THREE.MeshStandardMaterial({ color: opts.brass ?? '#d9ab52', metalness: 1, roughness: 0.22, envMapIntensity: 1.3 });
  for (const [r, y, tube] of [
    [0.9, -0.505, 0.016],
    [1.005, -0.975, 0.01],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 160), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }

  const span = 1.35;
  const plaque = new THREE.Mesh(
    new THREE.CylinderGeometry(0.963, 0.963, 0.21, 64, 1, true, -span / 2, span),
    new THREE.MeshStandardMaterial({ map: opts.plaque ?? plaqueTexture(), metalness: 0.85, roughness: 0.3, envMapIntensity: 1.2 }),
  );
  plaque.position.y = -0.76;
  g.add(plaque);

  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -1.102;
  g.add(blob);
  return g;
}
