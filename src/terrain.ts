// The ground inside the globe: a snowy disc with the frozen Warta running across it.
import * as THREE from 'three';

export const GROUND_Y = -0.5;
export const DISC_R = 0.86;
export const RIVER_W = 0.065;

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Centre line of the river, as z for a given x. North bank (old town) is -z, the camera looks from +z. */
export const riverZ = (x: number): number => 0.16 + 0.05 * Math.sin(x * 3 + 0.4);

/** Height of the snow above GROUND_Y. */
export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let h = smooth(0.72, 0.86, r) * 0.075;
  h += 0.004 * Math.sin(x * 23 + z * 7) * Math.cos(z * 19 - x * 5);
  const d = Math.abs(z - riverZ(x));
  h -= 0.024 * (1 - smooth(RIVER_W - 0.005, RIVER_W + 0.03, d));
  return h;
}

export const groundY = (x: number, z: number): number => GROUND_Y + heightAt(x, z);

export function buildTerrain(): THREE.Group {
  const group = new THREE.Group();

  const geo = new THREE.PlaneGeometry(DISC_R * 2, DISC_R * 2, 200, 200);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const snow = new THREE.Color('#f6f9ff');
  const shade = new THREE.Color('#cfdcee');
  const bank = new THREE.Color('#8fa7b8');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > DISC_R) {
      x *= DISC_R / r;
      z *= DISC_R / r;
    }
    const h = heightAt(x, z);
    pos.setXYZ(i, x, GROUND_Y + h, z);
    const d = Math.abs(z - riverZ(x));
    c.copy(snow).lerp(shade, clamp(-h * 30, 0, 0.6) + 0.15 * Math.sin(x * 40) * Math.sin(z * 37));
    c.lerp(bank, 1 - smooth(RIVER_W - 0.01, RIVER_W + 0.02, d));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }),
  );
  ground.receiveShadow = true;
  group.add(ground);

  // Frozen Warta: a glossy strip, wider than the carved bed so its edges hide under the snow.
  const half = RIVER_W + 0.03;
  const verts: number[] = [];
  const idx: number[] = [];
  const steps = 120;
  let row = 0;
  for (let i = 0; i <= steps; i++) {
    const x = -0.86 + (1.72 * i) / steps;
    const z0 = riverZ(x) - half;
    const z1 = riverZ(x) + half;
    if (Math.hypot(x, z0) > 0.82 || Math.hypot(x, z1) > 0.82) continue;
    verts.push(x, GROUND_Y - 0.013, z0, x, GROUND_Y - 0.013, z1);
    if (row > 0) {
      const a = (row - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    row++;
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  rg.setIndex(idx);
  rg.computeVertexNormals();
  const river = new THREE.Mesh(
    rg,
    new THREE.MeshPhysicalMaterial({
      color: '#86bcd6',
      roughness: 0.28,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.4,
    }),
  );
  river.receiveShadow = true;
  group.add(river);
  return group;
}
