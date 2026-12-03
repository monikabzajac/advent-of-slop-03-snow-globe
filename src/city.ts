// Gorzów Wielkopolski in miniature: the cathedral over the old market, tenements, the tram, the frozen Warta
// with its bridge, the Spichlerz granary on the south bank, and the Stal speedway track.
import * as THREE from 'three';
import { GROUND_Y, groundY, riverZ } from './terrain';
import { boardsTexture, facade, flagTexture, pick, rng, tramTexture, type FacadeOptions } from './textures';

const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

const SNOW = std('#f7faff', { roughness: 0.95 });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function at<T extends THREE.Object3D>(o: T, x: number, z: number, lift = 0): T {
  o.position.set(x, groundY(x, z) + lift, z);
  return o;
}

function painted(o: FacadeOptions, rough = 0.85): THREE.MeshStandardMaterial {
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
function gableRoof(w: number, d: number, rh: number, color: THREE.ColorRepresentation): THREE.Group {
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
  sn.moveTo(-a - 0.004, -0.002);
  sn.lineTo(0, rh + 0.011);
  sn.lineTo(a + 0.004, -0.002);
  sn.lineTo(a, 0);
  sn.lineTo(0, rh);
  sn.lineTo(-a, 0);
  sn.closePath();
  const cap = new THREE.ExtrudeGeometry(sn, { depth: d + ov * 2 + 0.006, bevelEnabled: false });
  cap.translate(0, 0, -(d / 2 + ov + 0.003));
  g.add(mesh(cap, SNOW));
  return g;
}

function snowSlab(w: number, d: number): THREE.Mesh {
  return mesh(new THREE.BoxGeometry(w + 0.006, 0.006, d + 0.006), SNOW);
}

function house(w: number, h: number, d: number, wall: string, roof: string, seed: number): THREE.Group {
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

function pine(height: number, seed: number): THREE.Group {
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

function lamp(): THREE.Group {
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

function cathedral(): THREE.Group {
  const g = new THREE.Group();
  const brickWall = '#97402d';
  // nave
  const L = 0.3;
  const H = 0.14;
  const D = 0.13;
  const nave = mesh(
    new THREE.BoxGeometry(L, H, D),
    painted({ w: L, h: H, wall: brickWall, floors: 1, cols: 5, lit: 1, seed: 21, brick: true, gothic: true, stained: true }),
  );
  nave.position.set(0.03, H / 2, 0);
  g.add(nave);
  const roof = gableRoof(D, L, 0.1, '#7c3524');
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0.03, H, 0);
  g.add(roof);
  // apse
  const apse = mesh(new THREE.CylinderGeometry(0.06, 0.06, H * 0.92, 7, 1, false, 0, Math.PI), nave.material as THREE.Material);
  apse.position.set(0.18, H * 0.46, 0);
  g.add(apse);
  const apseRoof = mesh(new THREE.ConeGeometry(0.062, 0.07, 7, 1, false, 0, Math.PI), std('#7c3524', { roughness: 0.7 }));
  apseRoof.position.set(0.18, H * 0.92 + 0.035, 0);
  g.add(apseRoof);

  // tower
  const tw = 0.12;
  const th = 0.31;
  const towerMat = painted({ w: tw, h: th, wall: brickWall, floors: 4, cols: 2, lit: 0.35, seed: 5, brick: true, gothic: true });
  const tower = mesh(new THREE.BoxGeometry(tw, th, tw), towerMat);
  tower.position.set(-0.17, th / 2, 0);
  g.add(tower);
  const ledge = snowSlab(tw, tw);
  ledge.position.set(-0.17, th + 0.003, 0);
  g.add(ledge);
  // clock
  const clock = new THREE.Mesh(
    new THREE.CircleGeometry(0.026, 32),
    new THREE.MeshStandardMaterial({ color: '#f5ecd0', emissive: '#ffe8b0', emissiveIntensity: 0.9 }),
  );
  clock.position.set(-0.17, th - 0.05, tw / 2 + 0.002);
  g.add(clock);
  const handMat = new THREE.MeshBasicMaterial({ color: '#1a1410' });
  const hour = new THREE.Mesh(new THREE.PlaneGeometry(0.003, 0.014), handMat);
  hour.geometry.translate(0, 0.007, 0);
  hour.position.copy(clock.position).add(new THREE.Vector3(0, 0, 0.001));
  const minute = new THREE.Mesh(new THREE.PlaneGeometry(0.002, 0.021), handMat);
  minute.geometry.translate(0, 0.0105, 0);
  minute.position.copy(hour.position).add(new THREE.Vector3(0, 0, 0.0005));
  g.add(hour, minute);
  g.userData.hands = { hour, minute };
  // octagonal lantern and spire
  const oct = mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.075, 8), towerMat);
  oct.position.set(-0.17, th + 0.04, 0);
  g.add(oct);
  const octSnow = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 8), SNOW);
  octSnow.position.set(-0.17, th + 0.08, 0);
  g.add(octSnow);
  const spire = mesh(new THREE.ConeGeometry(0.05, 0.17, 8), std('#3f5a50', { roughness: 0.5, metalness: 0.3 }));
  spire.position.set(-0.17, th + 0.08 + 0.085, 0);
  g.add(spire);
  const gold = std('#e3b450', { metalness: 1, roughness: 0.25 });
  const ball = mesh(new THREE.SphereGeometry(0.007, 10, 8), gold);
  ball.position.set(-0.17, th + 0.255, 0);
  g.add(ball);
  const crossV = mesh(new THREE.BoxGeometry(0.003, 0.03, 0.003), gold);
  crossV.position.set(-0.17, th + 0.275, 0);
  const crossH = mesh(new THREE.BoxGeometry(0.016, 0.003, 0.003), gold);
  crossH.position.set(-0.17, th + 0.28, 0);
  g.add(crossV, crossH);
  return g;
}

function spichlerz(): THREE.Group {
  const g = new THREE.Group();
  const w = 0.25;
  const h = 0.12;
  const d = 0.13;
  const body = mesh(
    new THREE.BoxGeometry(w, h, d),
    painted({ w, h, wall: '#efe6d6', floors: 3, cols: 7, lit: 0.45, seed: 33, timber: true }),
  );
  body.position.y = h / 2;
  g.add(body);
  const roof = gableRoof(d, w, 0.1, '#8a3b2c');
  roof.rotation.y = Math.PI / 2;
  roof.position.y = h;
  g.add(roof);
  // the hoist dormer that granaries have
  const dormer = mesh(new THREE.BoxGeometry(0.04, 0.035, 0.03), std('#5a2418'));
  dormer.position.set(0, h + 0.03, d / 2 - 0.01);
  g.add(dormer);
  const dr = gableRoof(0.046, 0.036, 0.025, '#8a3b2c');
  dr.position.set(0, h + 0.048, d / 2 - 0.01);
  g.add(dr);
  return g;
}

function bridge(): THREE.Group {
  const g = new THREE.Group();
  const x = 0.06;
  const z0 = 0.03;
  const z1 = 0.33;
  const len = z1 - z0;
  const deckY = GROUND_Y + 0.013;
  const stone = std('#b9b2a6', { roughness: 0.8 });
  const deck = mesh(new THREE.BoxGeometry(0.085, 0.012, len), stone);
  deck.position.set(x, deckY, (z0 + z1) / 2);
  g.add(deck);
  const sn = mesh(new THREE.BoxGeometry(0.07, 0.004, len), SNOW);
  sn.position.set(x, deckY + 0.008, (z0 + z1) / 2);
  g.add(sn);
  const iron = std('#2d3440', { metalness: 0.5, roughness: 0.45 });
  for (const side of [-1, 1]) {
    const rail = mesh(new THREE.BoxGeometry(0.003, 0.003, len), iron);
    rail.position.set(x + side * 0.04, deckY + 0.022, (z0 + z1) / 2);
    g.add(rail);
    for (let i = 0; i <= 12; i++) {
      const p = mesh(new THREE.BoxGeometry(0.002, 0.016, 0.002), iron);
      p.position.set(x + side * 0.04, deckY + 0.013, z0 + (len * i) / 12);
      g.add(p);
    }
    const l = lamp();
    l.scale.setScalar(0.85);
    l.position.set(x + side * 0.04, deckY + 0.006, riverZ(x));
    g.add(l);
  }
  // arches under the deck
  for (const zc of [riverZ(x) - 0.035, riverZ(x) + 0.035]) {
    const arch = mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16, Math.PI), stone);
    arch.rotation.y = Math.PI / 2;
    for (const side of [-1, 1]) {
      const a = arch.clone();
      a.position.set(x + side * 0.035, deckY - 0.03, zc);
      g.add(a);
    }
  }
  return g;
}

function tram(): THREE.Group {
  const g = new THREE.Group();
  const p = tramTexture();
  const mat = new THREE.MeshStandardMaterial({ map: p.map, emissiveMap: p.emissive, emissive: '#fff', emissiveIntensity: 2, roughness: 0.5 });
  const body = mesh(new THREE.BoxGeometry(0.17, 0.042, 0.042), mat);
  body.position.y = 0.027;
  g.add(body);
  const roof = mesh(new THREE.BoxGeometry(0.165, 0.006, 0.038), std('#b8232f', { roughness: 0.5 }));
  roof.position.y = 0.051;
  g.add(roof);
  const wire = std('#222');
  const panto = mesh(new THREE.BoxGeometry(0.03, 0.002, 0.002), wire);
  panto.position.set(0, 0.068, 0);
  panto.rotation.z = 0.5;
  g.add(panto);
  const bar = mesh(new THREE.BoxGeometry(0.002, 0.002, 0.03), wire);
  bar.position.set(0.012, 0.075, 0);
  g.add(bar);
  // headlights
  const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 6 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 4), hl);
      l.position.set(sx * 0.086, 0.014, sz * 0.013);
      g.add(l);
    }
  }
  return g;
}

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

function fountain(): THREE.Group {
  // Fontanna Pauckscha: a round basin and a bronze figure on a column.
  const g = new THREE.Group();
  const stone = std('#c9c1b3', { roughness: 0.8 });
  const basin = mesh(new THREE.CylinderGeometry(0.05, 0.054, 0.022, 24, 1, true), stone);
  (basin.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  basin.position.y = 0.011;
  g.add(basin);
  const ice = mesh(new THREE.CircleGeometry(0.049, 24), std('#bfe0ee', { roughness: 0.15 }));
  ice.rotation.x = -Math.PI / 2;
  ice.position.y = 0.016;
  g.add(ice);
  const rim = mesh(new THREE.TorusGeometry(0.051, 0.004, 6, 24), SNOW);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.022;
  g.add(rim);
  const col = mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.06, 10), stone);
  col.position.y = 0.03;
  g.add(col);
  const bronze = std('#6f5a3a', { metalness: 0.7, roughness: 0.35 });
  const body = mesh(new THREE.CapsuleGeometry(0.008, 0.02, 4, 8), bronze);
  body.position.y = 0.075;
  g.add(body);
  const head = mesh(new THREE.SphereGeometry(0.0065, 10, 8), bronze);
  head.position.y = 0.098;
  g.add(head);
  const arm = mesh(new THREE.CapsuleGeometry(0.003, 0.018, 3, 6), bronze);
  arm.position.set(0.008, 0.09, 0);
  arm.rotation.z = -0.9;
  g.add(arm);
  const hat = mesh(new THREE.SphereGeometry(0.007, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), SNOW);
  hat.position.y = 0.102;
  g.add(hat);
  return g;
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

export function buildCity(): City {
  const group = new THREE.Group();
  const r = rng(2026);

  // Old town on the north bank
  const cat = cathedral();
  at(cat, 0.0, -0.37);
  group.add(cat);

  const walls = ['#efd2a6', '#c86a55', '#a9c3b1', '#efe2c1', '#bba7cf', '#e9b4a0', '#9fbad6', '#f0c987'];
  const roofs = ['#7c3524', '#6b2c22', '#5b3a2e', '#8a4130'];
  const row = (xs: number[], z: number): void => {
    xs.forEach((x, i) => {
      const w = 0.088 + r() * 0.012;
      const h = 0.1 + r() * 0.06;
      const hz = z - r() * 0.015;
      const ho = house(w, h, 0.08, pick(r, walls), pick(r, roofs), 100 + i + Math.round(x * 100));
      // stand on the lowest corner so nothing floats
      const base = Math.min(groundY(x - w / 2, hz - 0.04), groundY(x + w / 2, hz + 0.04), groundY(x, hz));
      ho.position.set(x, base, hz);
      group.add(ho);
    });
  };
  row([-0.6, -0.505, -0.41, -0.315], -0.13);
  row([0.29, 0.385, 0.48, 0.575], -0.13);

  const tree = christmasTree();
  at(tree.group, 0.14, -0.2);
  group.add(tree.group);
  const fnt = fountain();
  at(fnt, -0.11, -0.2);
  group.add(fnt);

  // tram line along the north bank
  const railMat = std('#5d6470', { metalness: 0.7, roughness: 0.35 });
  for (const dz of [-0.012, 0.012]) {
    const rail = mesh(new THREE.BoxGeometry(1.2, 0.003, 0.003), railMat);
    rail.position.set(0, GROUND_Y + 0.002, dz);
    group.add(rail);
  }
  const tr = tram();
  tr.position.set(0, GROUND_Y + 0.002, 0);
  group.add(tr);

  // Warta, its bridge, and the south bank
  group.add(bridge());
  const sp = spichlerz();
  at(sp, -0.4, 0.45);
  group.add(sp);
  const sw = speedway();
  at(sw.group, 0.38, 0.48);
  group.add(sw.group);
  const sm = snowman();
  at(sm, -0.1, 0.6);
  sm.rotation.y = 0.3;
  group.add(sm);

  for (const x of [-0.62, -0.38, -0.16, 0.24, 0.46]) at(group.add(lamp()).children.at(-1)!, x, riverZ(x) + 0.12);
  for (const x of [-0.5, -0.2, 0.32, 0.6]) at(group.add(lamp()).children.at(-1)!, x, 0.035);

  // pines around the rim
  const ring: [number, number][] = [];
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (1.08 + (i / 14) * 0.84);
    ring.push([Math.cos(a) * 0.7, Math.sin(a) * 0.7]);
  }
  ring.push([-0.68, 0.22], [-0.6, 0.38], [0.66, 0.22], [0.12, 0.66], [-0.3, 0.64], [0.72, 0.05], [-0.74, 0.04]);
  ring.forEach(([x, z], i) => {
    const p = pine(0.1 + r() * 0.08, 300 + i);
    at(p, x, z, -0.004);
    group.add(p);
  });

  const lights: THREE.PointLight[] = [];
  const warm = new THREE.PointLight('#ffb86b', 0.014, 0.9, 2);
  warm.position.set(0.0, GROUND_Y + 0.14, 0.12);
  const treeGlow = new THREE.PointLight('#ffd0a0', 0.01, 0.5, 2);
  treeGlow.position.set(0.14, GROUND_Y + 0.12, -0.15);
  group.add(warm, treeGlow);
  lights.push(warm, treeGlow);

  const hands = cat.userData.hands as { hour: THREE.Mesh; minute: THREE.Mesh };
  const star = tree.group.getObjectByName('star');
  const lean = sw.rider.getObjectByName('lean');
  const a = 0.076 * 1.6;
  const b = 0.076;
  const pos = (th: number): [number, number] => [Math.cos(th) * a, Math.sin(th) * b];

  return {
    group,
    lights,
    update(t: number, dt: number): void {
      // the clock tells real Polish time, more or less
      const now = new Date();
      const m = now.getMinutes() + now.getSeconds() / 60;
      const h = (now.getHours() % 12) + m / 60;
      hands.minute.rotation.z = -(m / 60) * Math.PI * 2;
      hands.hour.rotation.z = -(h / 12) * Math.PI * 2;
      // tram rolls back and forth along the bank
      tr.position.x = 0.44 * Math.sin(t * 0.18);
      // speedway: four laps, anticlockwise, as it should be
      const th = -t * 1.6;
      const [x0, z0] = pos(th);
      const [x1, z1] = pos(th - 0.05);
      sw.rider.position.set(x0, 0.003, z0);
      sw.rider.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
      if (lean) lean.rotation.x = -0.45 - 0.15 * Math.abs(Math.cos(th));
      sw.flag.rotation.y = 0.4 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 3.1);
      // twinkle
      tree.bulbs.forEach((mat, i) => {
        mat.emissiveIntensity = 2 + 2.2 * Math.max(0, Math.sin(t * 2.4 + i * 1.7));
      });
      if (star) star.rotation.y += dt * 0.8;
    },
  };
}
