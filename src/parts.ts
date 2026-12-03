// Shared building blocks for the miniature: materials, roofs, houses, trees and lamps.
import * as THREE from 'three';
import { groundY } from './terrain';
import { facade, pick, rng, type FacadeOptions } from './textures';

export const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

export const SNOW = std('#f7faff', { roughness: 0.95 });

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function at<T extends THREE.Object3D>(o: T, x: number, z: number, lift = 0): T {
  o.position.set(x, groundY(x, z) + lift, z);
  return o;
}

export function painted(o: FacadeOptions, rough = 0.85): THREE.MeshStandardMaterial {
  const p = facade(o);
  return new THREE.MeshStandardMaterial({
    map: p.map,
    emissiveMap: p.emissive,
    emissive: '#ffffff',
    emissiveIntensity: 2.2,
    roughness: rough,
  });
}

/** Gable roof, triangle in the XY plane, ridge along z, with a cap of snow. */
export function gableRoof(w: number, d: number, rh: number, color: THREE.ColorRepresentation): THREE.Group {
  const g = new THREE.Group();
  const ov = 0.006;
  const a = w / 2 + ov;
  const s = new THREE.Shape();
  s.moveTo(-a, 0);
  s.lineTo(0, rh);
  s.lineTo(a, 0);
  s.closePath();
  const roof = new THREE.ExtrudeGeometry(s, { depth: d + ov * 2, bevelEnabled: false });
  roof.translate(0, 0, -(d / 2 + ov));
  g.add(mesh(roof, std(color, { roughness: 0.7 })));

  const sn = new THREE.Shape();
  // snow only on the upper part of the slopes, so the tiles show below it
  const k = 0.55;
  sn.moveTo(-a * k - 0.003, rh * (1 - k) + 0.001);
  sn.lineTo(0, rh + 0.009);
  sn.lineTo(a * k + 0.003, rh * (1 - k) + 0.001);
  sn.lineTo(a * k, rh * (1 - k));
  sn.lineTo(0, rh);
  sn.lineTo(-a * k, rh * (1 - k));
  sn.closePath();
  const cap = new THREE.ExtrudeGeometry(sn, { depth: d + ov * 2 + 0.006, bevelEnabled: false });
  cap.translate(0, 0, -(d / 2 + ov + 0.003));
  g.add(mesh(cap, SNOW));
  return g;
}

export function snowSlab(w: number, d: number): THREE.Mesh {
  return mesh(new THREE.BoxGeometry(w + 0.006, 0.006, d + 0.006), SNOW);
}

export function house(w: number, h: number, d: number, wall: string, roof: string, seed: number): THREE.Group {
  const g = new THREE.Group();
  const floors = h > 0.12 ? 4 : 3;
  const body = mesh(
    new THREE.BoxGeometry(w, h, d),
    painted({ w, h, wall, floors, cols: 3, lit: 0.55, seed, door: true }),
  );
  body.position.y = h / 2;
  g.add(body);
  const r = gableRoof(w, d, w * 0.55, roof);
  r.position.y = h;
  g.add(r);
  return g;
}

export function pine(height: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const r = rng(seed);
  const green = std(pick(r, ['#1f4d3a', '#24573f', '#1b4433']), { roughness: 0.9 });
  const trunk = mesh(new THREE.CylinderGeometry(0.006, 0.008, height * 0.2, 6), std('#4a2e1c'));
  trunk.position.y = height * 0.1;
  g.add(trunk);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const rad = height * (0.32 - i * 0.07);
    const th = height * (0.45 - i * 0.06);
    const y = height * (0.18 + i * 0.22);
    const cone = mesh(new THREE.ConeGeometry(rad, th, 9), green);
    cone.position.y = y + th / 2;
    cone.rotation.y = r() * 6;
    g.add(cone);
    const cap = mesh(new THREE.ConeGeometry(rad * 0.62, th * 0.45, 9), SNOW);
    cap.position.y = y + th * 0.78;
    cap.rotation.y = r() * 6;
    g.add(cap);
  }
  return g;
}

export function lamp(): THREE.Group {
  const g = new THREE.Group();
  const post = mesh(new THREE.CylinderGeometry(0.0022, 0.003, 0.075, 6), std('#1d1d22', { metalness: 0.6, roughness: 0.4 }));
  post.position.y = 0.0375;
  g.add(post);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 12, 8),
    new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffbf6a', emissiveIntensity: 5 }),
  );
  head.position.y = 0.079;
  g.add(head);
  const hat = mesh(new THREE.ConeGeometry(0.009, 0.006, 8), std('#1d1d22'));
  hat.position.y = 0.089;
  g.add(hat);
  const sn = mesh(new THREE.SphereGeometry(0.006, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), SNOW);
  sn.position.y = 0.091;
  g.add(sn);
  return g;
}

