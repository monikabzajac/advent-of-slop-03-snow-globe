// The cathedral again, worked over: a taller tower that starts in rough granite and goes on in brick, real ledges
// between the tiers of blind arcades (with snow on them), stepped corner pilasters, a sloping plinth; a bigger
// slate skirt, clock stage and silver bell helmet, so the top reads from across the globe; a steeper nave roof
// and stepped buttresses with snow caps.
import * as THREE from 'three';
import { BELL, bricks, clockFace, cnv, frieze, longRoof, naveWall, pointed, slate, tiles, tx } from '../cathedral';
import { mesh, SNOW, std } from '../parts';
import { rng } from '../textures';

/** Rough granite fieldstone: irregular courses of grey, beige and pinkish blocks in pale mortar. */
function granite(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number): void {
  const r = rng(seed);
  c.fillStyle = '#b9b3a8';
  c.fillRect(x0, y0, w, h);
  let y = y0;
  while (y < y0 + h) {
    const rowH = 22 + r() * 18;
    let x = x0 - r() * 30;
    while (x < x0 + w) {
      const bw = 28 + r() * 46;
      const tone = r();
      const base = tone < 0.3 ? [150, 140, 132] : tone < 0.6 ? [176, 160, 140] : tone < 0.85 ? [168, 138, 128] : [128, 124, 122];
      const k = 0.85 + r() * 0.25;
      c.fillStyle = `rgb(${Math.round(base[0]! * k)},${Math.round(base[1]! * k)},${Math.round(base[2]! * k)})`;
      c.beginPath();
      c.roundRect(x + 2, y + 2, bw - 4, rowH - 4, 7);
      c.fill();
      // a lit top edge and a shadowed bottom edge make each stone bulge a little
      c.fillStyle = 'rgba(255,250,240,0.18)';
      c.fillRect(x + 5, y + 3, bw - 10, 3);
      c.fillStyle = 'rgba(40,30,30,0.2)';
      c.fillRect(x + 5, y + rowH - 6, bw - 10, 3);
      x += bw;
    }
    y += rowH;
  }
}

/** A blind niche drawn for painting: deep shadow inside, a pale brick frame, so it survives the brush filter. */
function niche(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, slit: boolean): void {
  c.save();
  pointed(c, x - 5, y - 5, w + 10, h + 5);
  c.fillStyle = '#d7a181';
  c.fill();
  pointed(c, x, y, w, h);
  c.fillStyle = '#4e1d14';
  c.fill();
  // light falls in from the upper right
  c.clip();
  c.fillStyle = 'rgba(160,70,50,0.6)';
  c.fillRect(x + w * 0.55, y, w * 0.45, h);
  c.restore();
  if (slit) {
    c.fillStyle = '#ffd38a';
    pointed(c, x + w * 0.36, y + h * 0.28, w * 0.28, h * 0.46);
    c.fill();
  }
}

const TH = 1024;
const STONE = 640; // canvas y where the granite starts

function towerFace(portal: boolean, seed: number): THREE.CanvasTexture {
  const W = 512;
  const [cv, c] = cnv(W, TH);
  bricks(c, W, STONE, seed, 6);
  granite(c, 0, STONE, W, TH - STONE, seed + 100);
  // the brick part: belfry, two tiers of blind arcades, and a plain band with a round blind window
  const tiers = [
    { y: 14, h: 170, n: 4, slit: [] as number[] },
    { y: 200, h: 150, n: 5, slit: [2] },
    { y: 366, h: 150, n: 6, slit: [1, 4] },
  ];
  tiers.forEach((t, i) => {
    const pad = 34;
    const cw = (W - pad * 2) / t.n;
    for (let j = 0; j < t.n; j++) niche(c, pad + j * cw + cw * 0.12, t.y + 10, cw * 0.76, t.h - 18, t.slit.includes(j));
    frieze(c, W, t.y + t.h);
    if (i === 0) {
      // the belfry: two big pointed openings, louvres, a shaft between them
      for (const px of [W * 0.31, W * 0.69]) {
        c.fillStyle = '#c99b7c';
        pointed(c, px - 40, t.y + 14, 80, 150);
        c.fill();
        c.fillStyle = '#1f1514';
        pointed(c, px - 32, t.y + 22, 64, 142);
        c.fill();
        c.strokeStyle = '#5a3328';
        c.lineWidth = 4;
        for (let k = 0; k < 9; k++) {
          c.beginPath();
          c.moveTo(px - 30, t.y + 66 + k * 11);
          c.lineTo(px + 30, t.y + 60 + k * 11);
          c.stroke();
        }
      }
    }
  });
  // round blind window
  c.fillStyle = 'rgba(40,12,6,0.4)';
  c.beginPath();
  c.arc(W / 2, 578, 44, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#c99b7c';
  c.lineWidth = 6;
  c.stroke();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    c.beginPath();
    c.moveTo(W / 2, 578);
    c.lineTo(W / 2 + Math.cos(a) * 44, 578 + Math.sin(a) * 44);
    c.stroke();
  }
  // the granite part: the west and south portals, or a narrow slit window
  if (portal) {
    const pw = 190;
    const px = (W - pw) / 2;
    for (let k = 0; k < 5; k++) {
      c.fillStyle = k % 2 ? '#9d978d' : '#857f77';
      pointed(c, px + k * 10, 760 + k * 10, pw - k * 20, TH - 760 - k * 10);
      c.fill();
    }
    c.fillStyle = '#4a2c1c';
    pointed(c, px + 50, 810, pw - 100, TH - 810);
    c.fill();
    // wooden door boards and an iron ring
    c.strokeStyle = '#2e1a10';
    c.lineWidth = 3;
    for (let k = 1; k < 4; k++) {
      const x = px + 50 + ((pw - 100) * k) / 4;
      c.beginPath();
      c.moveTo(x, 830);
      c.lineTo(x, TH);
      c.stroke();
    }
    c.fillStyle = '#ffcf7a';
    c.beginPath();
    c.arc(W / 2 + 14, 930, 6, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillStyle = '#2a1d18';
    pointed(c, W / 2 - 16, 720, 32, 120);
    c.fill();
  }
  return tx(cv);
}

/** Origin at the foot of the tower; the nave runs east along +x. */
export function cathedral(): THREE.Group {
  const g = new THREE.Group();
  const W = 0.13;
  const H = 0.33;
  const yOf = (canvasY: number): number => H * (1 - canvasY / TH);
  const front = new THREE.MeshStandardMaterial({ map: towerFace(true, 3), roughness: 0.9 });
  const side = new THREE.MeshStandardMaterial({ map: towerFace(false, 4), roughness: 0.9 });
  const brickTop = std('#8a3d2b');
  const brick = std('#9a4a33');
  const stone = std('#a59f95');
  // faces: +x, -x, +y, -y, +z, -z ; the west face (-x) and the south face (+z) have portals
  const tower = mesh(new THREE.BoxGeometry(W, H, W), [side, front, brickTop, brickTop, front, side]);
  tower.position.y = H / 2;
  g.add(tower);

  // a sloping granite plinth
  const plinth = mesh(new THREE.CylinderGeometry((W / 2) * Math.SQRT2 + 0.004, (W / 2) * Math.SQRT2 + 0.014, 0.022, 4), stone);
  plinth.rotation.y = Math.PI / 4;
  plinth.position.y = 0.011;
  g.add(plinth);

  // stepped corner pilasters, granite below and brick above
  const stoneH = yOf(STONE);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lo = mesh(new THREE.BoxGeometry(0.026, stoneH, 0.026), stone);
      lo.position.set(sx * (W / 2 - 0.009), stoneH / 2, sz * (W / 2 - 0.009));
      g.add(lo);
      const hiH = H - stoneH - 0.004;
      const hi = mesh(new THREE.BoxGeometry(0.02, hiH, 0.02), brick);
      hi.position.set(sx * (W / 2 - 0.007), stoneH + hiH / 2, sz * (W / 2 - 0.007));
      g.add(hi);
    }
  }

  // ledges between the tiers, each with a line of snow on top
  for (const cy of [184, 350, 516, STONE]) {
    const y = yOf(cy);
    const grow = cy === STONE ? 0.016 : 0.01;
    const ledge = mesh(new THREE.BoxGeometry(W + grow, 0.007, W + grow), cy === STONE ? stone : std('#b76a4a'));
    ledge.position.y = y - 0.0035;
    g.add(ledge);
    const sn = mesh(new THREE.BoxGeometry(W + grow - 0.002, 0.003, W + grow - 0.002), SNOW);
    sn.position.y = y + 0.0015;
    g.add(sn);
  }

  // steep slate skirt, from the full tower to the narrow clock stage
  const U = 0.074;
  const skirtH = 0.08;
  const sl = slate();
  sl.repeat.set(4, 2);
  const slateMat = new THREE.MeshStandardMaterial({ map: sl, roughness: 0.6, metalness: 0.1 });
  const skirt = mesh(new THREE.CylinderGeometry((U / 2) * Math.SQRT2, (W / 2) * Math.SQRT2 + 0.016, skirtH, 4, 1, true), slateMat);
  skirt.rotation.y = Math.PI / 4;
  skirt.position.y = H + skirtH / 2;
  g.add(skirt);
  const eave = mesh(new THREE.CylinderGeometry((W / 2) * Math.SQRT2 + 0.006, (W / 2) * Math.SQRT2 + 0.018, 0.01, 4, 1, true), SNOW);
  eave.rotation.y = Math.PI / 4;
  eave.position.y = H + 0.004;
  g.add(eave);
  // snow along the four hips of the skirt
  const rB = (W / 2) * Math.SQRT2 + 0.016;
  const rT = (U / 2) * Math.SQRT2;
  const hipLen = Math.hypot(skirtH, rB - rT);
  const hipTilt = Math.atan2(rB - rT, skirtH);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const hip = new THREE.Group();
    hip.rotation.y = -a + Math.PI / 2;
    const bar = mesh(new THREE.BoxGeometry(0.005, hipLen, 0.005), SNOW);
    bar.rotation.z = hipTilt;
    bar.position.set((rB + rT) / 2 - 0.001, H + skirtH / 2, 0);
    hip.add(bar);
    g.add(hip);
  }

  // square clock stage with corner posts, clocks on all four sides
  const SH = 0.078;
  const clock = new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.85 });
  const stage = mesh(new THREE.BoxGeometry(U, SH, U), [clock, clock, brickTop, brickTop, clock, clock]);
  const stageY = H + skirtH - 0.03;
  stage.position.y = stageY + SH / 2;
  g.add(stage);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = mesh(new THREE.BoxGeometry(0.009, SH, 0.009), brick);
      post.position.set(sx * (U / 2), stageY + SH / 2, sz * (U / 2));
      g.add(post);
    }
  }
  const cornice = mesh(new THREE.BoxGeometry(U + 0.014, 0.007, U + 0.014), std('#b76a4a'));
  cornice.position.y = stageY + SH;
  g.add(cornice);
  const corniceSnow = mesh(new THREE.BoxGeometry(U + 0.012, 0.003, U + 0.012), SNOW);
  corniceSnow.position.y = stageY + SH + 0.004;
  g.add(corniceSnow);

  // the silver bell helmet, bigger than the stage, like the real one
  const silver = std('#d3d9e0', { metalness: 0.85, roughness: 0.28, flatShading: true });
  const domeY = stageY + SH + 0.005;
  const K = 1.35;
  const dome = mesh(new THREE.LatheGeometry(BELL.map(([r, y]) => new THREE.Vector2(r * K, y * K)), 16), silver);
  dome.position.y = domeY;
  g.add(dome);
  const domeSnow = mesh(
    new THREE.LatheGeometry(
      [
        [0.0362, 0.008],
        [0.0356, 0.013],
        [0.031, 0.021],
      ].map(([r, y]) => new THREE.Vector2(r! * K, y! * K)),
      16,
    ),
    SNOW,
  );
  domeSnow.position.y = domeY;
  g.add(domeSnow);

  // open lantern with a warm light inside, a little helmet, the spire, a gold ball and a cross
  const lanY = domeY + 0.035 * K - 0.002;
  const ring = (r: number, y: number): void => {
    const d = mesh(new THREE.CylinderGeometry(r, r, 0.004, 16), silver);
    d.position.y = y;
    g.add(d);
  };
  ring(0.02, lanY);
  const colH = 0.03;
  const col = new THREE.CylinderGeometry(0.0018, 0.0018, colH, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = mesh(col, silver);
    p.position.set(Math.cos(a) * 0.016, lanY + colH / 2, Math.sin(a) * 0.016);
    g.add(p);
  }
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, colH * 0.85, 12),
    new THREE.MeshStandardMaterial({ color: '#ffdca0', emissive: '#ffb85a', emissiveIntensity: 3 }),
  );
  glow.position.y = lanY + colH / 2;
  g.add(glow);
  ring(0.021, lanY + colH);
  const cap = mesh(new THREE.LatheGeometry(BELL.map(([r, y]) => new THREE.Vector2(r * 0.6, y * 0.7)), 16), silver);
  cap.position.y = lanY + colH + 0.001;
  g.add(cap);
  const spire = mesh(new THREE.ConeGeometry(0.003, 0.05, 6), silver);
  spire.position.y = lanY + colH + 0.022 + 0.025;
  g.add(spire);
  const gold = std('#e3b450', { metalness: 1, roughness: 0.25 });
  const ball = mesh(new THREE.SphereGeometry(0.0045, 10, 8), gold);
  ball.position.y = lanY + colH + 0.03;
  g.add(ball);
  const crossY = lanY + colH + 0.075;
  const cv = mesh(new THREE.BoxGeometry(0.0022, 0.016, 0.0022), gold);
  cv.position.y = crossY;
  g.add(cv);
  const chz = mesh(new THREE.BoxGeometry(0.01, 0.0022, 0.0022), gold);
  chz.position.y = crossY + 0.003;
  g.add(chz);

  // nave: brick walls, tall three-light windows, the big steep red roof
  const L = 0.32;
  const NH = 0.075;
  const D = 0.16;
  const wall = naveWall(L, NH);
  const naveMat = new THREE.MeshStandardMaterial({ map: wall.map, emissiveMap: wall.emissive, emissive: '#fff', emissiveIntensity: 1.6, roughness: 0.9 });
  const nave = mesh(new THREE.BoxGeometry(L, NH, D), [brickTop, brickTop, brickTop, brickTop, naveMat, naveMat]);
  const nx = W / 2 + L / 2 - 0.004;
  nave.position.set(nx, NH / 2, 0);
  g.add(nave);
  const roof = longRoof(L, D, 0.115, tiles(12), '#8a3d2b');
  roof.position.set(nx, NH, 0);
  g.add(roof);
  // stepped buttresses with a sloped snowy top on each step
  for (let i = 0; i <= 6; i++) {
    for (const sz of [-1, 1]) {
      const x = W / 2 + (L * i) / 6 - 0.004;
      const lo = mesh(new THREE.BoxGeometry(0.014, NH * 0.5, 0.024), brickTop);
      lo.position.set(x, NH * 0.25, sz * (D / 2 + 0.011));
      g.add(lo);
      const hi = mesh(new THREE.BoxGeometry(0.012, NH * 0.42, 0.014), brickTop);
      hi.position.set(x, NH * 0.5 + NH * 0.21, sz * (D / 2 + 0.006));
      g.add(hi);
      for (const [yy, dz, wz] of [
        [NH * 0.5, 0.011, 0.024],
        [NH * 0.92, 0.006, 0.014],
      ] as const) {
        const cap = mesh(new THREE.BoxGeometry(0.015, 0.003, wz + 0.002), SNOW);
        cap.position.set(x, yy + 0.0015, sz * (D / 2 + dz));
        g.add(cap);
      }
    }
  }
  // polygonal apse with a hipped red roof
  const apseR = D / 2;
  const apse = mesh(new THREE.CylinderGeometry(apseR, apseR, NH, 6, 1, true, 0, Math.PI), naveMat);
  apse.position.set(W / 2 + L - 0.004, NH / 2, 0);
  g.add(apse);
  const apseRoofMat = new THREE.MeshStandardMaterial({ map: tiles(13), roughness: 0.75 });
  const apseRoof = mesh(new THREE.ConeGeometry(apseR + 0.008, 0.115, 6, 1, true, 0, Math.PI), apseRoofMat);
  apseRoof.position.set(W / 2 + L - 0.004, NH + 0.0575, 0);
  g.add(apseRoof);
  g.scale.setScalar(1.18);
  return g;
}
