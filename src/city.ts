// Gorzów Wielkopolski in miniature, laid out like the view from the Dominanta roundabout: the Old Town Bridge
// over the frozen Warta to the white arch in the viaduct, the boulevard, the cathedral over the old town behind.
import * as THREE from 'three';
import { cathedral } from './cathedral';
import { barge, boulevard, dominanta, oldBridge, spichlerz, tram, viaduct } from './landmarks';
import { at, house, lamp, mesh, pine, SNOW, std } from './parts';
import { GROUND_Y, groundY, riverZ } from './terrain';
import { boardsTexture, flagTexture, pick, rng } from './textures';

function christmasTree(): { group: THREE.Group; bulbs: THREE.MeshStandardMaterial[] } {
  const group = pine(0.2, 99);
  const r = rng(4);
  const bulbs: THREE.MeshStandardMaterial[] = [];
  const colors = ['#ff3b4e', '#ffd23f', '#4dabff', '#ff8c2a', '#ffffff'];
  for (const c of colors) bulbs.push(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3 }));
  const geo = new THREE.SphereGeometry(0.0045, 8, 6);
  for (let i = 0; i < 46; i++) {
    const t = r();
    const y = 0.05 + t * 0.13;
    const rad = (0.065 * (1 - t) + 0.008) * 1.02;
    const a = r() * Math.PI * 2;
    const b = new THREE.Mesh(geo, bulbs[i % bulbs.length]!);
    b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    group.add(b);
  }
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.014),
    new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffcc33', emissiveIntensity: 6 }),
  );
  star.position.y = 0.21;
  star.name = 'star';
  group.add(star);
  return { group, bulbs };
}


function speedway(): { group: THREE.Group; rider: THREE.Group; flag: THREE.Mesh } {
  const group = new THREE.Group();
  const sx = 1.6;
  const track = mesh(new THREE.RingGeometry(0.058, 0.094, 64), std('#6e5646', { roughness: 1 }));
  track.rotation.x = -Math.PI / 2;
  track.scale.set(sx, 1, 1);
  track.position.y = 0.003;
  group.add(track);
  const line = mesh(new THREE.RingGeometry(0.056, 0.059, 64), std('#ffffff'));
  line.rotation.x = -Math.PI / 2;
  line.scale.set(sx, 1, 1);
  line.position.y = 0.0035;
  group.add(line);
  const boards = new THREE.Mesh(
    new THREE.CylinderGeometry(0.097, 0.097, 0.012, 96, 1, true),
    new THREE.MeshStandardMaterial({ map: boardsTexture(), side: THREE.DoubleSide, roughness: 0.6 }),
  );
  boards.scale.set(sx, 1, 1);
  boards.position.y = 0.007;
  boards.castShadow = true;
  group.add(boards);

  // rider: outer group turns to the heading, inner group leans into the corner
  const rider = new THREE.Group();
  const lean = new THREE.Group();
  lean.name = 'lean';
  rider.add(lean);
  const black = std('#151515', { roughness: 0.5 });
  const frame = mesh(new THREE.BoxGeometry(0.024, 0.006, 0.004), black);
  frame.position.y = 0.01;
  lean.add(frame);
  for (const wx of [-0.012, 0.012]) {
    const wheel = mesh(new THREE.TorusGeometry(0.006, 0.0018, 6, 12), black);
    wheel.position.set(wx, 0.007, 0);
    lean.add(wheel);
  }
  const suit = mesh(new THREE.CapsuleGeometry(0.0045, 0.012, 3, 8), std('#1f4fa8'));
  suit.position.set(-0.002, 0.021, 0);
  suit.rotation.z = -0.7;
  lean.add(suit);
  const helmet = mesh(new THREE.SphereGeometry(0.0055, 10, 8), std('#ffd21f', { roughness: 0.3 }));
  helmet.position.set(0.004, 0.029, 0);
  lean.add(helmet);
  const bars = mesh(new THREE.BoxGeometry(0.002, 0.002, 0.014), black);
  bars.position.set(0.01, 0.02, 0);
  lean.add(bars);
  rider.scale.setScalar(1.7);
  group.add(rider);

  // flag pole
  const pole = mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.13, 6), std('#ddd', { metalness: 0.6, roughness: 0.3 }));
  pole.position.set(-0.17, 0.065, -0.05);
  group.add(pole);
  const fg = new THREE.PlaneGeometry(0.06, 0.038, 12, 1);
  fg.translate(0.03, 0, 0);
  const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(-0.17, 0.11, -0.05);
  flag.castShadow = true;
  group.add(flag);
  return { group, rider, flag };
}

function snowman(): THREE.Group {
  const g = new THREE.Group();
  const s = std('#fbfdff', { roughness: 0.9 });
  const sizes = [0.028, 0.02, 0.014];
  let y = 0;
  for (const r of sizes) {
    const b = mesh(new THREE.SphereGeometry(r, 16, 12), s);
    y += r * 0.85;
    b.position.y = y;
    y += r * 0.85;
    g.add(b);
  }
  const headY = y - sizes[2]! * 0.85;
  const coal = std('#111');
  for (const ex of [-0.005, 0.005]) {
    const e = mesh(new THREE.SphereGeometry(0.0022, 6, 4), coal);
    e.position.set(ex, headY + 0.004, 0.012);
    g.add(e);
  }
  const nose = mesh(new THREE.ConeGeometry(0.0028, 0.016, 8), std('#ff7a1a'));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, headY, 0.019);
  g.add(nose);
  const scarf = mesh(new THREE.TorusGeometry(0.014, 0.0045, 6, 16), std('#d22a3a'));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = headY - 0.012;
  g.add(scarf);
  const hat = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.016, 12), std('#1d1d22'));
  hat.position.y = headY + 0.018;
  g.add(hat);
  const brim = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.002, 16), std('#1d1d22'));
  brim.position.y = headY + 0.011;
  g.add(brim);
  return g;
}
export interface City {
  group: THREE.Group;
  lights: THREE.PointLight[];
  update(t: number, dt: number): void;
}

const TRAM_Z = -0.15;
const BRIDGE_X = 0.06;

export interface City {
  group: THREE.Group;
  lights: THREE.PointLight[];
  /** The golden dome of the Dominanta, in the city's own space, for the magic to come from. */
  dome: THREE.Object3D;
  update(t: number, dt: number): void;
}

export function buildCity(): City {
  const group = new THREE.Group();
  const r = rng(2026);

  // North bank, from the river back: the boulevard, the viaduct, the street with the tram, the old town.
  group.add(boulevard(-0.7, 0.7));
  const via = viaduct(-0.72, 0.72, BRIDGE_X - 0.055, BRIDGE_X + 0.055);
  via.group.position.y = GROUND_Y;
  group.add(via.group);
  for (const x of [-0.56, -0.29, -0.11, 0.25, 0.47]) at(group.add(lamp()).children.at(-1)!, x, 0.03);
  const bg = barge();
  bg.position.set(-0.36, GROUND_Y - 0.008, riverZ(-0.36) - 0.032);
  group.add(bg);

  const railMat = std('#5d6470', { metalness: 0.7, roughness: 0.35 });
  for (const dz of [-0.012, 0.012]) {
    const rail = mesh(new THREE.BoxGeometry(1.3, 0.003, 0.003), railMat);
    rail.position.set(0, GROUND_Y + 0.002, TRAM_Z + dz);
    group.add(rail);
  }
  const tr = tram();
  tr.position.set(0, GROUND_Y + 0.002, TRAM_Z);
  group.add(tr);

  const cat = cathedral();
  at(cat, -0.24, -0.38);
  group.add(cat);

  const walls = ['#efe6d6', '#e8d3b0', '#f1ece2', '#d9c2a3', '#e6d9c9', '#f0e0c8', '#cfd6dc'];
  const roofs = ['#b5452c', '#a63d27', '#c1502f', '#9a3a26'];
  const row = (xs: number[], z: number): void => {
    xs.forEach((x, i) => {
      const w = 0.085 + r() * 0.015;
      const h = 0.1 + r() * 0.04;
      const hz = z - r() * 0.012;
      const ho = house(w, h, 0.075, pick(r, walls), pick(r, roofs), 100 + i + Math.round(x * 100));
      const base = Math.min(groundY(x - w / 2, hz - 0.04), groundY(x + w / 2, hz + 0.04), groundY(x, hz));
      ho.position.set(x, base, hz);
      group.add(ho);
    });
  };
  row([-0.64, -0.55], -0.26);
  row([0.3, 0.395, 0.49, 0.585], -0.25);
  row([0.25, 0.345, 0.44], -0.42);

  const tree = christmasTree();
  at(tree.group, 0.2, -0.21);
  group.add(tree.group);

  // The Warta, the Old Town Bridge, and the south bank with the Dominanta
  group.add(oldBridge(BRIDGE_X, 0.035, 0.32));
  const dom = dominanta();
  at(dom.group, BRIDGE_X, 0.48);
  dom.group.scale.setScalar(1.3);
  group.add(dom.group);
  const sp = spichlerz();
  at(sp, 0.44, 0.4);
  sp.rotation.y = -0.15;
  group.add(sp);
  const sw = speedway();
  at(sw.group, -0.42, 0.47);
  group.add(sw.group);
  const sm = snowman();
  at(sm, -0.17, 0.62);
  sm.rotation.y = 0.3;
  group.add(sm);
  for (const x of [-0.6, -0.25, 0.25]) at(group.add(lamp()).children.at(-1)!, x, riverZ(x) + 0.105);

  // pines around the rim
  const ring: [number, number][] = [];
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (1.08 + (i / 14) * 0.84);
    ring.push([Math.cos(a) * 0.71, Math.sin(a) * 0.71]);
  }
  ring.push([-0.7, 0.26], [0.7, 0.24], [0.3, 0.66], [-0.05, 0.7], [0.62, 0.48], [-0.25, 0.52]);
  ring.forEach(([x, z], i) => {
    const p = pine(0.1 + r() * 0.08, 300 + i);
    at(p, x, z, -0.004);
    group.add(p);
  });

  const lights: THREE.PointLight[] = [];
  const warm = new THREE.PointLight('#ffb86b', 0.014, 0.9, 2);
  warm.position.set(0.0, GROUND_Y + 0.12, 0.1);
  const gold = new THREE.PointLight('#ffc060', 0.02, 0.6, 2);
  gold.position.set(BRIDGE_X, GROUND_Y + 0.14, 0.48);
  const treeGlow = new THREE.PointLight('#ffd0a0', 0.01, 0.5, 2);
  treeGlow.position.set(0.2, GROUND_Y + 0.12, -0.16);
  group.add(warm, gold, treeGlow);
  lights.push(warm, gold, treeGlow);

  const star = tree.group.getObjectByName('star');
  const lean = sw.rider.getObjectByName('lean');
  const a = 0.076 * 1.6;
  const b = 0.076;
  const pos = (th: number): [number, number] => [Math.cos(th) * a, Math.sin(th) * b];

  return {
    group,
    lights,
    dome: dom.dome,
    update(t: number, dt: number): void {
      // the tram through the old town, the train across the viaduct
      tr.position.x = 0.56 * Math.sin(t * 0.18);
      via.train.position.x = 0.55 * Math.sin(t * 0.11 + 2);
      // the golden dome turns slowly and breathes light
      dom.dome.rotation.y += dt * 0.25;
      dom.glow.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 1.3);
      gold.intensity = 0.016 + 0.01 * Math.sin(t * 1.3);
      via.lights.forEach((m, i) => {
        m.emissiveIntensity = 1.6 + 2 * Math.max(0, Math.sin(t * 1.9 + i * 2.1));
      });
      // speedway: four laps, anticlockwise, as it should be
      const th = -t * 1.6;
      const [x0, z0] = pos(th);
      const [x1, z1] = pos(th - 0.05);
      sw.rider.position.set(x0, 0.003, z0);
      sw.rider.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
      if (lean) lean.rotation.x = -0.45 - 0.15 * Math.abs(Math.cos(th));
      sw.flag.rotation.y = 0.4 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 3.1);
      tree.bulbs.forEach((mat, i) => {
        mat.emissiveIntensity = 2 + 2.2 * Math.max(0, Math.sin(t * 2.4 + i * 1.7));
      });
      if (star) star.rotation.y += dt * 0.8;
    },
  };
}
