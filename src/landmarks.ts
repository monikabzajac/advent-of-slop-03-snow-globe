// The places that make it Gorzów, after photos of the real ones: the cream arched railway viaduct with its white
// steel arch over the road from the Old Town Bridge, the Dominanta on the roundabout across the river, the
// half-timbered Spichlerz, the barge moored at the boulevard, the green tram.
import * as THREE from 'three';
import { lamp, mesh, painted, pine, SNOW, std } from './parts';
import { GROUND_Y, RIVER_W, riverZ } from './terrain';
import { tramTexture } from './textures';

/** Where public/ is, relative to the page: './' at the root, '../' on a page one folder down. */
export const assetRoot = { value: import.meta.env.BASE_URL };

const loader = new THREE.TextureLoader();
function tex(name: string, rx = 1, ry = 1): THREE.Texture {
  const t = loader.load(`${assetRoot.value}textures/${name}`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

function cnv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (c === null) throw new Error('No 2D canvas');
  return [cv, c];
}
function ctex(cv: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---- viaduct ---------------------------------------------------------------------------------------------
const ARCH = 0.06; // spacing of the arches
const VH = 0.092; // height to the top of the railing
const VD = 0.07; // depth
const PARAPET = 40 / 360; // share of the texture height above the deck: the railing

/** Three arches of cream plaster: two glazed shopfronts, lit, and one open. Transparent where open. */
function viaductTile(): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const W = 720;
  const H = 360;
  const [cv, c] = cnv(W, H);
  const [ev, e] = cnv(W, H);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  // body
  c.fillStyle = '#e9dfc6';
  c.fillRect(0, 40, W, H - 40);
  for (let i = 0; i < 1400; i++) {
    c.fillStyle = `rgba(${Math.random() < 0.5 ? '120,100,70' : '255,255,255'},${0.04 + Math.random() * 0.05})`;
    c.fillRect(Math.random() * W, 40 + Math.random() * (H - 40), 2, 2);
  }
  // cornice and snow on it
  c.fillStyle = '#d8ccb0';
  c.fillRect(0, 40, W, 18);
  c.fillStyle = 'rgba(90,70,40,0.35)';
  c.fillRect(0, 58, W, 3);
  c.fillStyle = '#f6f9ff';
  c.fillRect(0, 37, W, 6);
  // railing
  c.fillStyle = '#3a3f47';
  c.fillRect(0, 4, W, 4);
  c.fillRect(0, 30, W, 3);
  for (let x = 6; x < W; x += 24) c.fillRect(x, 4, 3, 34);
  for (let i = 0; i < 3; i++) {
    const cx = i * 240 + 120;
    const r = 84;
    const top = 112;
    const path = (ctx: CanvasRenderingContext2D, inset = 0): void => {
      ctx.beginPath();
      ctx.moveTo(cx - r + inset, H);
      ctx.lineTo(cx - r + inset, top + r);
      ctx.arc(cx, top + r, r - inset, Math.PI, 0);
      ctx.lineTo(cx + r - inset, H);
      ctx.closePath();
    };
    // arch rim
    c.fillStyle = '#d3c5a5';
    c.beginPath();
    c.arc(cx, top + r, r + 12, Math.PI, 0);
    c.lineTo(cx + r, top + r);
    c.arc(cx, top + r, r, 0, Math.PI, true);
    c.fill();
    // pier shading
    c.fillStyle = 'rgba(120,100,70,0.12)';
    c.fillRect(cx + r + 6, 70, 18, H - 70);
    if (i === 2) {
      c.save();
      path(c);
      c.globalCompositeOperation = 'destination-out';
      c.fill();
      c.restore();
      continue;
    }
    for (const ctx of [c, e]) {
      const g = ctx.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, '#ffd28a');
      g.addColorStop(1, '#e8893a');
      ctx.fillStyle = ctx === c ? g : g;
      path(ctx, 6);
      ctx.fill();
      ctx.strokeStyle = '#2b2a2c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, top + 10);
      ctx.lineTo(cx, H);
      ctx.moveTo(cx - r + 6, top + r + 20);
      ctx.lineTo(cx + r - 6, top + r + 20);
      for (const m of [-0.5, 0.5]) {
        ctx.moveTo(cx + m * r, top + r * 0.25);
        ctx.lineTo(cx + m * r, H);
      }
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, top + r, r - 6, Math.PI, 0);
      ctx.stroke();
    }
    // a café sign and snow on the sill
    c.fillStyle = '#f6f9ff';
    c.fillRect(cx - r - 6, H - 6, 2 * r + 12, 6);
  }
  // parapet gaps between railing bars are open
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let x = 9; x < W; x += 24) {
    c.fillRect(x, 8, 21, 22);
  }
  c.fillRect(0, 0, W, 4);
  c.fillRect(0, 33, W, 4);
  c.restore();
  return { map: ctex(cv), emissive: ctex(ev) };
}

export interface Viaduct {
  group: THREE.Group;
  train: THREE.Group;
  lights: THREE.MeshStandardMaterial[];
}

/** The viaduct along x from x0 to x1 with a gap for the road at [g0, g1], front face at z = 0. */
export function viaduct(x0: number, x1: number, g0: number, g1: number): Viaduct {
  const group = new THREE.Group();
  const tile = viaductTile();
  const deckY = VH * (1 - PARAPET);
  const cream = std('#e6dbc1', { roughness: 0.9 });
  const segment = (a: number, b: number): void => {
    const L = b - a;
    const map = tile.map.clone();
    const em = tile.emissive.clone();
    for (const t of [map, em]) {
      t.repeat.set(L / (ARCH * 3), 1);
      t.needsUpdate = true;
    }
    const mat = new THREE.MeshStandardMaterial({
      map,
      emissiveMap: em,
      emissive: '#ffffff',
      emissiveIntensity: 1.3,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.9,
    });
    for (const [z, ry] of [
      [0, 0],
      [-VD, Math.PI],
    ] as const) {
      const p = mesh(new THREE.PlaneGeometry(L, VH), mat);
      p.position.set((a + b) / 2, VH / 2, z);
      p.rotation.y = ry;
      group.add(p);
    }
    const deck = mesh(new THREE.BoxGeometry(L, 0.008, VD), cream);
    deck.position.set((a + b) / 2, deckY - 0.004, -VD / 2);
    group.add(deck);
    const snow = mesh(new THREE.BoxGeometry(L, 0.002, VD - 0.004), SNOW);
    snow.position.set((a + b) / 2, deckY + 0.001, -VD / 2);
    group.add(snow);
    // piers between the faces, so the arches read as tunnels and not as cut-outs
    for (let x = a; x <= b + 1e-6; x += ARCH) {
      const pier = mesh(new THREE.BoxGeometry(0.016, deckY - 0.01, VD - 0.002), cream);
      pier.position.set(x, (deckY - 0.01) / 2, -VD / 2);
      group.add(pier);
    }
  };
  segment(x0, g0);
  segment(g1, x1);

  // the white steel tied arch over the road
  const white = std('#eef2f6', { roughness: 0.3, metalness: 0.35 });
  const span = g1 - g0;
  const sdeck = mesh(new THREE.BoxGeometry(span + 0.01, 0.01, VD), white);
  sdeck.position.set((g0 + g1) / 2, deckY - 0.005, -VD / 2);
  group.add(sdeck);
  for (const z of [0.002, -VD - 0.002]) {
    const arch = mesh(new THREE.TorusGeometry(span / 2 + 0.006, 0.0045, 8, 32, Math.PI), white);
    arch.scale.set(1, 0.95, 1);
    arch.position.set((g0 + g1) / 2, deckY, z);
    group.add(arch);
    for (let i = 1; i < 8; i++) {
      const x = g0 - 0.006 + ((span + 0.012) * i) / 8;
      const u = (x - (g0 + g1) / 2) / (span / 2 + 0.006);
      const hgt = Math.sqrt(Math.max(0, 1 - u * u)) * (span / 2 + 0.006) * 0.95;
      const hanger = mesh(new THREE.BoxGeometry(0.0012, hgt, 0.0012), white);
      hanger.position.set(x, deckY + hgt / 2, z);
      group.add(hanger);
    }
  }

  for (const dx of [-0.02, 0, 0.02]) {
    const u = dx / (span / 2 + 0.006);
    const y = deckY + Math.sqrt(1 - u * u) * (span / 2 + 0.006) * 0.95;
    const brace = mesh(new THREE.BoxGeometry(0.003, 0.003, VD + 0.004), white);
    brace.position.set((g0 + g1) / 2 + dx, y, -VD / 2);
    group.add(brace);
  }
  // the road under the arch, out to the street behind
  const road = mesh(new THREE.PlaneGeometry(span - 0.01, 0.2), std('#4a4d53', { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set((g0 + g1) / 2, 0.0015, -0.065);
  group.add(road);

  const railMat = std('#4d535c', { metalness: 0.7, roughness: 0.35 });
  for (const dz of [-0.008, 0.008]) {
    const rail = mesh(new THREE.BoxGeometry(x1 - x0 - 0.02, 0.003, 0.002), railMat);
    rail.position.set((x0 + x1) / 2, deckY + 0.003, -VD / 2 + dz);
    group.add(rail);
  }

  // fairy lights along the railing
  const lights = ['#fff2c8', '#ffd27a', '#ffe9b0'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3 }),
  );
  const bulb = new THREE.SphereGeometry(0.0022, 6, 4);
  let k = 0;
  for (let x = x0 + 0.01; x < x1 - 0.01; x += 0.016) {
    const b = new THREE.Mesh(bulb, lights[k++ % 3]!);
    b.position.set(x, VH - 0.002 - 0.003 * Math.sin(((x - x0) / 0.016) * Math.PI) ** 2, 0.004);
    group.add(b);
  }

  // a regional train: red below, cream above
  const train = new THREE.Group();
  const p = tramTexture('#f2e7c9', '#c8202c', 'GORZÓW WLKP.');
  const tmat = new THREE.MeshStandardMaterial({ map: p.map, emissiveMap: p.emissive, emissive: '#fff', emissiveIntensity: 2, roughness: 0.5 });
  for (const cx of [-0.063, 0.063]) {
    const car = mesh(new THREE.BoxGeometry(0.122, 0.032, 0.026), tmat);
    car.position.set(cx, 0.018, 0);
    train.add(car);
    const roof = mesh(new THREE.BoxGeometry(0.118, 0.004, 0.024), SNOW);
    roof.position.set(cx, 0.036, 0);
    train.add(roof);
  }
  const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 6 });
  for (const sx of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 4), hl);
    l.position.set(sx * 0.125, 0.01, 0);
    train.add(l);
  }
  train.position.set(0, deckY + 0.004, -VD / 2);
  group.add(train);
  return { group, train, lights };
}

// ---- the boulevard -----------------------------------------------------------------------------------------
/** Red paving between the viaduct and the river, dusted with snow, with little conifers in planters. */
export function boulevard(x0: number, x1: number): THREE.Group {
  const g = new THREE.Group();
  const verts: number[] = [];
  const idx: number[] = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const z1 = riverZ(x) - RIVER_W + 0.012;
    verts.push(x, GROUND_Y + 0.0045, 0.004, x, GROUND_Y + 0.0045, z1);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const paving = new THREE.Mesh(geo, std('#d9a297', { roughness: 0.9 }));
  paving.receiveShadow = true;
  g.add(paving);
  for (let x = x0 + 0.05; x < x1 - 0.03; x += 0.09) {
    if (Math.abs(x - 0.06) < 0.07) continue;
    const pot = mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.008, 8), std('#8d8a86'));
    const z = 0.02;
    pot.position.set(x, GROUND_Y + 0.008, z);
    g.add(pot);
    const t = pine(0.04, Math.round(x * 1000));
    t.position.set(x, GROUND_Y + 0.011, z);
    g.add(t);
  }
  return g;
}

/** The barge with a green roof, moored at the boulevard and frozen into the ice. Runs along x. */
export function barge(): THREE.Group {
  const g = new THREE.Group();
  const hull = mesh(new THREE.BoxGeometry(0.17, 0.016, 0.036), std('#1d3249', { roughness: 0.6 }));
  hull.position.y = 0.004;
  g.add(hull);
  const bow = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12, 1, false, 0, Math.PI), std('#1d3249', { roughness: 0.6 }));
  bow.position.set(0.085, 0.004, 0);
  g.add(bow);
  const cabin = mesh(
    new THREE.BoxGeometry(0.14, 0.018, 0.03),
    painted({ w: 0.14, h: 0.018, wall: '#eef0ee', floors: 1, cols: 9, lit: 0.9, seed: 61 }),
  );
  cabin.position.y = 0.021;
  g.add(cabin);
  const roofGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.144, 16, 1, false, -Math.PI / 2, Math.PI);
  roofGeo.rotateZ(Math.PI / 2);
  const roof = mesh(roofGeo, std('#1f9a7e', { roughness: 0.5 }));
  roof.scale.set(1, 0.45, 1);
  roof.position.y = 0.03;
  g.add(roof);
  const sn = mesh(roofGeo.clone(), SNOW);
  sn.scale.set(0.98, 0.47, 0.6);
  sn.position.y = 0.0305;
  g.add(sn);
  return g;
}

// ---- the Dominanta -----------------------------------------------------------------------------------------
export interface Dominanta {
  group: THREE.Group;
  dome: THREE.Mesh;
  glow: THREE.MeshStandardMaterial;
}

/** The roundabout across the river: a snowy mound, low concrete shells, blue steel legs and a golden dome. */
export function dominanta(): Dominanta {
  const group = new THREE.Group();
  const road = mesh(new THREE.RingGeometry(0.085, 0.125, 64), std('#7b8088', { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.0025;
  group.add(road);
  const line = mesh(new THREE.RingGeometry(0.1035, 0.1065, 64), std('#f4f4f0'));
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.003;
  group.add(line);
  const kerb = mesh(new THREE.TorusGeometry(0.085, 0.003, 6, 64), std('#b8b4ac'));
  kerb.rotation.x = -Math.PI / 2;
  kerb.position.y = 0.003;
  group.add(kerb);
  const mound = mesh(new THREE.SphereGeometry(0.2, 48, 8, 0, Math.PI * 2, 0, 0.42), SNOW);
  mound.position.y = -0.2 + 0.2 * (1 - Math.cos(0.42)) - 0.004;
  group.add(mound);

  const concrete = std('#a5a9ad', { roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const vg = new THREE.CylinderGeometry(0.013, 0.013, 0.036, 14, 1, true, -Math.PI / 2, Math.PI);
    vg.rotateX(-Math.PI / 2);
    const v = mesh(vg, concrete);
    v.rotation.y = -a + Math.PI / 2;
    v.position.set(Math.cos(a) * 0.05, 0.008, Math.sin(a) * 0.05);
    group.add(v);
    const cap = mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.036, 14, 1, true, -Math.PI / 4, Math.PI / 2).rotateX(-Math.PI / 2), SNOW);
    cap.rotation.copy(v.rotation);
    cap.position.copy(v.position);
    group.add(cap);
  }

  const blue = std('#2f62c4', { metalness: 0.45, roughness: 0.4 });
  const top = 0.072;
  for (let i = 0; i < 6; i++) {
    for (const twist of [1, -1]) {
      const a = (i / 6) * Math.PI * 2;
      const pts = [
        new THREE.Vector3(Math.cos(a) * 0.048, 0.012, Math.sin(a) * 0.048),
        new THREE.Vector3(Math.cos(a + twist * 0.45) * 0.044, 0.035, Math.sin(a + twist * 0.45) * 0.044),
        new THREE.Vector3(Math.cos(a + twist * 0.85) * 0.032, 0.055, Math.sin(a + twist * 0.85) * 0.032),
        new THREE.Vector3(Math.cos(a + twist * 1.1) * 0.02, top, Math.sin(a + twist * 1.1) * 0.02),
      ];
      const leg = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, twist > 0 ? 0.0026 : 0.0016, 6), blue);
      group.add(leg);
    }
  }
  const column = mesh(new THREE.CylinderGeometry(0.004, 0.006, top, 8), blue);
  column.position.y = top / 2;
  group.add(column);
  const ring = mesh(new THREE.TorusGeometry(0.021, 0.0025, 6, 24), blue);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = top;
  group.add(ring);

  const glow = new THREE.MeshStandardMaterial({
    color: '#e8b648',
    metalness: 0.9,
    roughness: 0.3,
    emissive: '#ffb030',
    emissiveIntensity: 0.6,
    flatShading: true,
  });
  const domeGeo = new THREE.IcosahedronGeometry(0.026, 2);
  const dome = mesh(domeGeo, glow);
  dome.scale.set(1, 1.12, 1);
  dome.position.y = top + 0.026;
  group.add(dome);
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(domeGeo, 1), new THREE.LineBasicMaterial({ color: '#7a5510' }));
  wire.scale.copy(dome.scale).multiplyScalar(1.004);
  wire.position.copy(dome.position);
  group.add(wire);
  const sn = mesh(new THREE.SphereGeometry(0.0265, 16, 6, 0, Math.PI * 2, 0, 0.6), SNOW);
  sn.scale.copy(dome.scale);
  sn.position.copy(dome.position);
  group.add(sn);
  return { group, dome, glow };
}

export function tram(): THREE.Group {
  const g = new THREE.Group();
  const p = tramTexture('#eef1ee', '#6fb52c', '  GORZÓW  ', '#3f7d14');
  const mat = new THREE.MeshStandardMaterial({ map: p.map, emissiveMap: p.emissive, emissive: '#fff', emissiveIntensity: 2, roughness: 0.5 });
  const body = mesh(new THREE.BoxGeometry(0.17, 0.04, 0.04), mat);
  body.position.y = 0.026;
  g.add(body);
  const roof = mesh(new THREE.BoxGeometry(0.16, 0.006, 0.036), std('#d9dde0', { roughness: 0.5 }));
  roof.position.y = 0.049;
  g.add(roof);
  const wire = std('#222');
  const panto = mesh(new THREE.BoxGeometry(0.03, 0.002, 0.002), wire);
  panto.position.set(0, 0.062, 0);
  panto.rotation.z = 0.5;
  g.add(panto);
  const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 6 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 4), hl);
      l.position.set(sx * 0.086, 0.013, sz * 0.012);
      g.add(l);
    }
  }
  return g;
}

/** The Spichlerz: long and low, timber-framed, under a big red roof with rows of dormers. Long side faces +z. */
export function spichlerz(): THREE.Group {
  const g = new THREE.Group();
  const w = 0.27;
  const h = 0.056;
  const d = 0.12;
  const rh = 0.075;
  const wall = new THREE.MeshStandardMaterial({ map: tex('spichlerz-wall.jpg'), roughness: 0.85 });
  const endMat = painted({ w: d, h, wall: '#f1e9da', floors: 2, cols: 3, lit: 0.6, seed: 41, timber: true });
  const plain = std('#efe6d6');
  const body = mesh(new THREE.BoxGeometry(w, h, d), [endMat, endMat, plain, plain, wall, wall]);
  body.position.y = h / 2;
  g.add(body);

  const ov = 0.008;
  const run = d / 2 + ov;
  const slope = Math.hypot(run, rh);
  const tilt = Math.atan2(run, rh);
  const roofMat = new THREE.MeshStandardMaterial({ map: tex('spichlerz-roof.jpg', 0.55, 1), side: THREE.DoubleSide, roughness: 0.7 });
  const front = mesh(new THREE.PlaneGeometry(w + ov * 2, slope), roofMat);
  front.rotation.set(-tilt, 0, 0);
  front.position.set(0, h + rh / 2 - (ov * rh) / run / 2, run / 2);
  g.add(front);
  const back = mesh(new THREE.PlaneGeometry(w + ov * 2, slope), roofMat);
  back.rotation.set(tilt, Math.PI, 0);
  back.position.set(0, h + rh / 2 - (ov * rh) / run / 2, -run / 2);
  g.add(back);
  // gable ends
  const tri = new THREE.Shape();
  tri.moveTo(-d / 2, 0);
  tri.lineTo(0, rh * (d / 2 / run));
  tri.lineTo(d / 2, 0);
  tri.closePath();
  for (const sx of [-1, 1]) {
    const gable = mesh(new THREE.ShapeGeometry(tri), std('#e9dfcd'));
    gable.rotation.y = (sx * Math.PI) / 2;
    gable.position.set((sx * w) / 2, h, 0);
    g.add(gable);
  }
  const ridge = mesh(new THREE.BoxGeometry(w + ov * 2, 0.006, 0.012), SNOW);
  ridge.position.y = h + rh - 0.002;
  g.add(ridge);
  for (const sz of [-1, 1]) {
    const eave = mesh(new THREE.BoxGeometry(w + ov * 2, 0.004, 0.01), SNOW);
    eave.position.set(0, h - 0.004, sz * (run - 0.004));
    g.add(eave);
  }
  return g;
}

/** Most Staromiejski: a red steel bridge on stone piers. Runs along z at the given x. */
export function oldBridge(x: number, z0: number, z1: number): THREE.Group {
  const g = new THREE.Group();
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;
  const deckY = GROUND_Y + 0.014;
  const red = std('#93283a', { roughness: 0.55, metalness: 0.3 });
  const deck = mesh(new THREE.BoxGeometry(0.09, 0.01, len), std('#8a8f96'));
  deck.position.set(x, deckY, zc);
  g.add(deck);
  const sn = mesh(new THREE.BoxGeometry(0.075, 0.003, len), SNOW);
  sn.position.set(x, deckY + 0.0065, zc);
  g.add(sn);
  for (const side of [-1, 1]) {
    const girder = mesh(new THREE.BoxGeometry(0.007, 0.02, len), red);
    girder.position.set(x + side * 0.045, deckY + 0.004, zc);
    g.add(girder);
    const rail = mesh(new THREE.BoxGeometry(0.003, 0.003, len), std('#2d3440', { metalness: 0.5, roughness: 0.4 }));
    rail.position.set(x + side * 0.045, deckY + 0.022, zc);
    g.add(rail);
    for (let i = 0; i <= 10; i++) {
      const p = mesh(new THREE.BoxGeometry(0.002, 0.012, 0.002), red);
      p.position.set(x + side * 0.045, deckY + 0.016, z0 + (len * i) / 10);
      g.add(p);
    }
    const l = lamp();
    l.scale.setScalar(0.8);
    l.position.set(x + side * 0.045, deckY + 0.014, riverZ(x));
    g.add(l);
  }
  // shallow red arches under the deck, stone piers in the ice
  const stone = std('#c9c0b0');
  const piers = [riverZ(x) - 0.04, riverZ(x) + 0.04];
  for (const zp of piers) {
    const pier = mesh(new THREE.BoxGeometry(0.07, 0.03, 0.022), stone);
    pier.position.set(x, deckY - 0.02, zp);
    g.add(pier);
  }
  for (const side of [-1, 1]) {
    const arch = mesh(new THREE.TorusGeometry(0.045, 0.004, 6, 24, Math.PI), red);
    arch.rotation.y = Math.PI / 2;
    arch.scale.set(1, 0.35, 1);
    arch.position.set(x + side * 0.04, deckY - 0.004, riverZ(x));
    g.add(arch);
  }
  return g;
}

