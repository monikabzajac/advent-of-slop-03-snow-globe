// The buildings that make it Gorzów, modelled after the real ones and wrapped in illustrations of them:
// the cathedral tower with its octagonal clock stage and copper onion dome, the arched railway viaduct along
// the Warta, the half-timbered Spichlerz, the red Old Town Bridge, the round glass Philharmonic.
import * as THREE from 'three';
import { gableRoof, lamp, mesh, painted, SNOW, std } from './parts';
import { GROUND_Y, riverZ } from './terrain';
import { tramTexture } from './textures';

const loader = new THREE.TextureLoader();
function tex(name: string, rx = 1, ry = 1): THREE.Texture {
  const t = loader.load(`${import.meta.env.BASE_URL}textures/${name}`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

const copper = (): THREE.MeshStandardMaterial => std('#5f8170', { metalness: 0.35, roughness: 0.5 });
const gold = (): THREE.MeshStandardMaterial => std('#e3b450', { metalness: 1, roughness: 0.25 });

function lathe(points: [number, number][], mat: THREE.Material, segments = 28): THREE.Mesh {
  return mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments), mat);
}

const ONION: [number, number][] = [
  [0.0, 0],
  [0.052, 0],
  [0.058, 0.012],
  [0.057, 0.026],
  [0.048, 0.04],
  [0.034, 0.05],
  [0.02, 0.056],
  [0.011, 0.061],
  [0.0, 0.062],
];

/** Katedra Wniebowzięcia NMP: origin at the foot of the tower; the nave runs east (+x). */
export function cathedral(): THREE.Group {
  const g = new THREE.Group();
  const W = 0.15;
  const H = 0.25;
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex('tower-body.jpg'), roughness: 0.85 });
  const brick = std('#8e3f2c');
  const tower = mesh(new THREE.BoxGeometry(W, H, W), [bodyMat, bodyMat, brick, brick, bodyMat, bodyMat]);
  tower.position.y = H / 2;
  g.add(tower);

  // copper hip roof from the square tower to the octagon, with snow along its eaves
  const cu = copper();
  const skirt = mesh(new THREE.CylinderGeometry(0.05, (W / 2) * Math.SQRT2 + 0.006, 0.04, 4, 1), cu);
  skirt.rotation.y = Math.PI / 4;
  skirt.position.y = H + 0.02;
  g.add(skirt);
  const eave = mesh(new THREE.CylinderGeometry((W / 2) * Math.SQRT2 - 0.012, (W / 2) * Math.SQRT2 + 0.009, 0.01, 4, 1), SNOW);
  eave.rotation.y = Math.PI / 4;
  eave.position.y = H + 0.005;
  g.add(eave);

  // octagonal clock stage
  const octTex = tex('tower-octagon.jpg', 4, 1);
  octTex.offset.x = 0.75;
  const oct = mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.07, 8, 1, true),
    new THREE.MeshStandardMaterial({ map: octTex, roughness: 0.85 }),
  );
  oct.rotation.y = Math.PI / 8;
  oct.position.y = H + 0.058;
  g.add(oct);
  const cornice = mesh(new THREE.CylinderGeometry(0.055, 0.053, 0.006, 8), brick);
  cornice.rotation.y = Math.PI / 8;
  cornice.position.y = H + 0.094;
  g.add(cornice);

  // copper onion dome, with snow on its shoulders
  const domeY = H + 0.097;
  const dome = lathe(ONION, cu);
  dome.position.y = domeY;
  g.add(dome);
  const shoulder = lathe(
    [
      [0.0585, 0.03],
      [0.0505, 0.0405],
      [0.04, 0.0485],
    ],
    SNOW,
  );
  (shoulder.material as THREE.Material).side = THREE.DoubleSide;
  shoulder.position.y = domeY;
  g.add(shoulder);

  // open lantern with a bell, a small onion, ball and cross
  const lanY = domeY + 0.058;
  const floor = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 12), cu);
  floor.position.y = lanY;
  g.add(floor);
  const post = new THREE.CylinderGeometry(0.0018, 0.0018, 0.026, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = mesh(post, cu);
    p.position.set(Math.cos(a) * 0.016, lanY + 0.015, Math.sin(a) * 0.016);
    g.add(p);
  }
  const bell = mesh(new THREE.SphereGeometry(0.0065, 10, 8), gold());
  bell.position.y = lanY + 0.013;
  g.add(bell);
  const cap = lathe(ONION.map(([r, y]) => [r * 0.42, y * 0.55]), cu);
  cap.position.y = lanY + 0.028;
  g.add(cap);
  const ball = mesh(new THREE.SphereGeometry(0.004, 8, 6), gold());
  ball.position.y = lanY + 0.064;
  g.add(ball);
  const crossV = mesh(new THREE.BoxGeometry(0.002, 0.024, 0.002), gold());
  crossV.position.y = lanY + 0.078;
  const crossH = mesh(new THREE.BoxGeometry(0.012, 0.002, 0.002), gold());
  crossH.position.y = lanY + 0.082;
  g.add(crossV, crossH);

  // the nave: brick, tall pointed windows, a steep red roof; an apse at the east end
  const L = 0.27;
  const NH = 0.13;
  const D = 0.14;
  const navMat = painted({ w: L, h: NH, wall: '#97402d', floors: 1, cols: 5, lit: 1, seed: 21, brick: true, gothic: true, stained: true });
  const nave = mesh(new THREE.BoxGeometry(L, NH, D), navMat);
  nave.position.set(W / 2 + L / 2, NH / 2, 0);
  g.add(nave);
  const roof = gableRoof(D, L, 0.11, '#a0442b');
  roof.rotation.y = Math.PI / 2;
  roof.position.set(W / 2 + L / 2, NH, 0);
  g.add(roof);
  const apse = mesh(new THREE.CylinderGeometry(0.062, 0.062, NH * 0.92, 7, 1, false, 0, Math.PI), navMat);
  apse.position.set(W / 2 + L, NH * 0.46, 0);
  g.add(apse);
  const apseRoof = mesh(new THREE.ConeGeometry(0.064, 0.08, 7, 1, false, 0, Math.PI), std('#a0442b', { roughness: 0.7 }));
  apseRoof.position.set(W / 2 + L, NH * 0.92 + 0.04, 0);
  g.add(apseRoof);
  g.scale.setScalar(1.12);
  return g;
}

export interface Viaduct {
  group: THREE.Group;
  train: THREE.Group;
}

/** The railway viaduct: brick arches with cafés in some of them, a train on top. Runs along x. */
export function viaduct(): Viaduct {
  const group = new THREE.Group();
  const L = 1.44;
  const H = 0.097;
  const D = 0.07;
  const mat = new THREE.MeshStandardMaterial({
    map: tex('viaduct.png', 3, 1),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const front = mesh(new THREE.PlaneGeometry(L, H), mat);
  front.position.set(0, H / 2, 0);
  group.add(front);
  const back = mesh(new THREE.PlaneGeometry(L, H), mat);
  back.position.set(0, H / 2, -D);
  back.rotation.y = Math.PI;
  group.add(back);
  const deckY = H * 0.8;
  const sand = std('#d6b98e', { roughness: 0.9 });
  const deck = mesh(new THREE.BoxGeometry(L, 0.008, D), sand);
  deck.position.set(0, deckY, -D / 2);
  group.add(deck);
  const ballast = mesh(new THREE.BoxGeometry(L, 0.003, D - 0.004), SNOW);
  ballast.position.set(0, deckY + 0.0055, -D / 2);
  group.add(ballast);
  for (const sx of [-1, 1]) {
    const end = mesh(new THREE.BoxGeometry(0.02, deckY, D), sand);
    end.position.set((sx * (L - 0.02)) / 2, deckY / 2, -D / 2);
    group.add(end);
  }
  const railMat = std('#4d535c', { metalness: 0.7, roughness: 0.35 });
  for (const dz of [-0.008, 0.008]) {
    const rail = mesh(new THREE.BoxGeometry(L - 0.04, 0.003, 0.002), railMat);
    rail.position.set(0, deckY + 0.008, -D / 2 + dz);
    group.add(rail);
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
  train.position.set(0, deckY + 0.006, -D / 2);
  group.add(train);
  return { group, train };
}

/** Gorzów's modern trams are green and white. */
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
  const red = std('#b8322d', { roughness: 0.55, metalness: 0.3 });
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

function glassTexture(): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const make = (glow: boolean): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 128;
    const c = cv.getContext('2d');
    if (c === null) throw new Error('No 2D canvas');
    c.fillStyle = glow ? '#000' : '#ece7dc';
    c.fillRect(0, 0, 1024, 128);
    const g = c.createLinearGradient(0, 20, 0, 118);
    g.addColorStop(0, '#e0913a');
    g.addColorStop(1, '#8a4318');
    c.fillStyle = g;
    c.fillRect(0, 22, 1024, 96);
    c.fillStyle = glow ? '#000' : '#f4f1ea';
    for (let x = 0; x < 1024; x += 24) c.fillRect(x, 22, 3, 96);
    c.fillRect(0, 66, 1024, 4);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: make(false), emissive: make(true) };
}

/** Filharmonia Gorzowska: a curved glass front under a flat white roof. */
export function filharmonia(): THREE.Group {
  const g = new THREE.Group();
  const R = 0.09;
  const H = 0.07;
  const gt = glassTexture();
  const glass = new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissive, emissive: '#fff', emissiveIntensity: 0.55, roughness: 0.25 });
  const drum = mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true, -Math.PI / 2, Math.PI), glass);
  drum.position.y = H / 2;
  g.add(drum);
  const roof = mesh(new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.008, 48, 1, false, -Math.PI / 2, Math.PI), std('#f2efe8'));
  roof.position.y = H + 0.004;
  g.add(roof);
  const sn = mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.003, 48, 1, false, -Math.PI / 2, Math.PI), SNOW);
  sn.position.y = H + 0.0095;
  g.add(sn);
  const hall = mesh(new THREE.BoxGeometry(R * 2 + 0.016, H + 0.03, 0.08), std('#e6e0d4'));
  hall.position.set(0, (H + 0.03) / 2, -0.04);
  g.add(hall);
  const hallSnow = mesh(new THREE.BoxGeometry(R * 2 + 0.02, 0.004, 0.084), SNOW);
  hallSnow.position.set(0, H + 0.032, -0.04);
  g.add(hallSnow);
  return g;
}
