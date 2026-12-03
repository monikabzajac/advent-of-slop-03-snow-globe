// Katedra Wniebowzięcia NMP, after photos of the real one: a massive square brick tower with tiers of blind
// pointed arcades, a steep dark slate roof skirt, a narrower square clock stage, a silver bell dome with an open
// lantern and a spire; a long nave under a huge steep red roof, buttresses and tall windows, a polygonal apse.
import * as THREE from 'three';
import { mesh, SNOW, std } from './parts';
import { rng } from './textures';

export function cnv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (c === null) throw new Error('No 2D canvas');
  return [cv, c];
}
export function tx(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function bricks(c: CanvasRenderingContext2D, w: number, h: number, seed: number, bh = 5): void {
  const r = rng(seed);
  c.fillStyle = '#6e2f22';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += bh) {
    const off = (y / bh) % 2 ? 6 : 0;
    for (let x = -off; x < w; x += 12) {
      const k = 0.78 + r() * 0.34;
      const burnt = r() < 0.08 ? 0.7 : 1;
      c.fillStyle = `rgb(${Math.round(168 * k * burnt)},${Math.round(76 * k * burnt)},${Math.round(52 * k * burnt)})`;
      c.fillRect(x + 0.6, y + 0.6, 10.8, bh - 1.2);
    }
  }
}

export function pointed(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w * 0.55);
  c.quadraticCurveTo(x, y + w * 0.05, x + w / 2, y);
  c.quadraticCurveTo(x + w, y + w * 0.05, x + w, y + w * 0.55);
  c.lineTo(x + w, y + h);
  c.closePath();
}

/** Recessed blind niche: darker inside, a lit edge on one side, a shadow on the other. */
export function niche(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, slit: boolean): void {
  c.save();
  pointed(c, x, y, w, h);
  c.fillStyle = 'rgba(40,12,6,0.34)';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(255,200,160,0.18)';
  c.stroke();
  c.restore();
  if (slit) {
    c.fillStyle = '#1c1414';
    pointed(c, x + w * 0.38, y + h * 0.25, w * 0.24, h * 0.5);
    c.fill();
  }
}

export function frieze(c: CanvasRenderingContext2D, w: number, y: number): void {
  c.fillStyle = '#b76a4a';
  c.fillRect(0, y, w, 6);
  c.fillStyle = 'rgba(30,10,5,0.35)';
  c.fillRect(0, y + 6, w, 2);
  for (let x = 0; x < w; x += 10) {
    c.fillStyle = '#9b5038';
    c.fillRect(x, y + 8, 6, 5);
  }
  // snow on the ledge
  c.fillStyle = '#f3f6fb';
  c.fillRect(0, y - 2, w, 2);
}

function towerFace(portal: boolean, seed: number): THREE.CanvasTexture {
  const W = 512;
  const H = 720;
  const [cv, c] = cnv(W, H);
  bricks(c, W, H, seed);
  // corner pilasters
  c.fillStyle = 'rgba(255,190,150,0.08)';
  c.fillRect(0, 0, 26, H);
  c.fillRect(W - 26, 0, 26, H);
  const tiers = [
    { y: 18, h: 120, n: 6, slit: [1, 4] },
    { y: 152, h: 120, n: 6, slit: [2, 3] },
    { y: 286, h: 120, n: 5, slit: [2] },
    { y: 420, h: 110, n: 3, slit: [] as number[] },
  ];
  tiers.forEach((t, i) => {
    const pad = 40;
    const cw = (W - pad * 2) / t.n;
    for (let j = 0; j < t.n; j++) niche(c, pad + j * cw + cw * 0.12, t.y + 10, cw * 0.76, t.h - 18, t.slit.includes(j));
    frieze(c, W, t.y + t.h);
    if (i === 0) {
      // the belfry: paired openings with louvres
      for (const px of [W * 0.33, W * 0.6]) {
        c.fillStyle = '#231816';
        pointed(c, px - 22, t.y + 26, 44, 84);
        c.fill();
        c.strokeStyle = '#4b2a22';
        c.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.moveTo(px - 20, t.y + 54 + k * 9);
          c.lineTo(px + 20, t.y + 50 + k * 9);
          c.stroke();
        }
      }
    }
  });
  // bottom storey: plain wall, a big window, the portal on the west and south faces
  const by = 545;
  if (portal) {
    const pw = 150;
    const px = (W - pw) / 2;
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? '#8e3f2b' : '#7a3424';
      pointed(c, px + k * 9, by + 30 + k * 9, pw - k * 18, H - by - 30 - k * 9);
      c.fill();
    }
    c.fillStyle = '#3a2216';
    pointed(c, px + 40, by + 70, pw - 80, H - by - 70);
    c.fill();
    c.strokeStyle = '#1c100a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(W / 2, by + 80);
    c.lineTo(W / 2, H);
    c.stroke();
  } else {
    niche(c, W * 0.38, by + 20, W * 0.24, 140, true);
  }
  return tx(cv);
}

export function clockFace(): THREE.CanvasTexture {
  const S = 256;
  const [cv, c] = cnv(S, S);
  bricks(c, S, S, 77, 6);
  frieze(c, S, S - 16);
  const cx = S / 2;
  const cy = S * 0.48;
  const R = S * 0.3;
  c.fillStyle = '#e9e1cc';
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#2b2118';
  c.lineWidth = 4;
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.lineWidth = i % 3 === 0 ? 5 : 2.5;
    c.beginPath();
    c.moveTo(cx + Math.sin(a) * R * 0.72, cy - Math.cos(a) * R * 0.72);
    c.lineTo(cx + Math.sin(a) * R * 0.9, cy - Math.cos(a) * R * 0.9);
    c.stroke();
  }
  c.strokeStyle = '#a77a25';
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + R * 0.35, cy - R * 0.32);
  c.stroke();
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx - R * 0.05, cy - R * 0.72);
  c.stroke();
  return tx(cv);
}

export function slate(): THREE.CanvasTexture {
  const [cv, c] = cnv(256, 256);
  const r = rng(9);
  c.fillStyle = '#41464f';
  c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    const off = (y / 8) % 2 ? 7 : 0;
    for (let x = -off; x < 256; x += 14) {
      const k = 0.85 + r() * 0.3;
      c.fillStyle = `rgb(${Math.round(70 * k)},${Math.round(76 * k)},${Math.round(86 * k)})`;
      c.fillRect(x + 1, y + 1, 12, 6);
    }
  }
  // a dusting of snow caught on the courses
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(240,245,255,${0.3 + r() * 0.5})`;
    c.fillRect(r() * 256, Math.floor(r() * 32) * 8 + 6, 4 + r() * 10, 2);
  }
  const t = tx(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Red clay tiles, with snow lying on the upper part of the slope (top of the canvas is the ridge). */
export function tiles(seed: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const [cv, c] = cnv(W, H);
  const r = rng(seed);
  c.fillStyle = '#8f3320';
  c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 9) {
    const off = (y / 9) % 2 ? 6 : 0;
    for (let x = -off; x < W; x += 12) {
      const k = 0.82 + r() * 0.3;
      c.fillStyle = `rgb(${Math.round(196 * k)},${Math.round(78 * k)},${Math.round(48 * k)})`;
      c.beginPath();
      c.moveTo(x + 1, y);
      c.lineTo(x + 11, y);
      c.lineTo(x + 11, y + 6);
      c.quadraticCurveTo(x + 6, y + 10, x + 1, y + 6);
      c.fill();
    }
  }
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(246,249,255,0.95)');
  g.addColorStop(0.28, 'rgba(246,249,255,0.75)');
  g.addColorStop(0.5, 'rgba(246,249,255,0.15)');
  g.addColorStop(1, 'rgba(246,249,255,0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) {
    const y = r() * H * 0.8;
    c.fillStyle = `rgba(246,249,255,${(1 - y / H) * 0.7})`;
    c.fillRect(r() * W, Math.floor(y / 9) * 9 + 7, 3 + r() * 9, 2);
  }
  // snow along the eave
  c.fillStyle = 'rgba(246,249,255,0.9)';
  c.fillRect(0, H - 6, W, 6);
  return tx(cv);
}

export function naveWall(L: number, h: number): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const W = 1024;
  const H = Math.round((W * h) / L);
  const [cv, c] = cnv(W, H);
  const [ev, e] = cnv(W, H);
  bricks(c, W, H, 31);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  const r = rng(5);
  const n = 6;
  const cw = W / n;
  const colors = ['#ff5a5a', '#4aa8ff', '#ffd24a', '#7dffa0', '#c88bff', '#ff9a3c'];
  for (let i = 0; i < n; i++) {
    const ww = cw * 0.4;
    const x = i * cw + (cw - ww) / 2;
    const y = H * 0.16;
    const wh = H * 0.7;
    c.fillStyle = '#c99b7c';
    pointed(c, x - 4, y - 4, ww + 8, wh + 8);
    c.fill();
    for (const ctx of [c, e]) {
      ctx.save();
      pointed(ctx, x, y, ww, wh);
      ctx.clip();
      ctx.fillStyle = ctx === c ? '#2a1830' : '#000';
      ctx.fillRect(x, y, ww, wh);
      for (let k = 0; k < 40; k++) {
        ctx.fillStyle = colors[Math.floor(r() * colors.length)]!;
        ctx.globalAlpha = ctx === c ? 0.75 : 0.9;
        ctx.fillRect(x + r() * ww - 4, y + r() * wh - 4, 8, 10);
      }
      ctx.restore();
    }
    // mullions: three lights
    c.strokeStyle = '#c99b7c';
    c.lineWidth = 3;
    for (const m of [1 / 3, 2 / 3]) {
      c.beginPath();
      c.moveTo(x + ww * m, y + ww * 0.3);
      c.lineTo(x + ww * m, y + wh);
      c.stroke();
    }
    // buttress between windows
    c.fillStyle = 'rgba(255,190,150,0.1)';
    c.fillRect(i * cw - 8, 0, 16, H);
  }
  frieze(c, W, 4);
  return { map: tx(cv), emissive: tx(ev) };
}

/** Two roof slopes along x (ridge along x), plain gable triangles at the ends. */
export function longRoof(L: number, span: number, rh: number, map: THREE.Texture, gableColor: string): THREE.Group {
  const g = new THREE.Group();
  const ov = 0.008;
  const run = span / 2 + ov;
  const slopeLen = Math.hypot(run, rh * (run / (span / 2)));
  const rise = rh * (run / (span / 2));
  const tilt = Math.atan2(run, rise);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const p = mesh(new THREE.PlaneGeometry(L + ov, slopeLen), mat);
    p.rotation.set(s * -tilt, s > 0 ? 0 : Math.PI, 0);
    p.position.set(0, rise / 2 - (rise - rh), (s * run) / 2);
    g.add(p);
  }
  const tri = new THREE.Shape();
  tri.moveTo(-span / 2, 0);
  tri.lineTo(0, rh);
  tri.lineTo(span / 2, 0);
  tri.closePath();
  for (const sx of [-1, 1]) {
    const gab = mesh(new THREE.ShapeGeometry(tri), std(gableColor));
    gab.rotation.y = (sx * Math.PI) / 2;
    gab.position.x = (sx * L) / 2;
    g.add(gab);
  }
  const ridge = mesh(new THREE.BoxGeometry(L + ov, 0.006, 0.012), SNOW);
  ridge.position.y = rh;
  g.add(ridge);
  return g;
}

export const BELL: [number, number][] = [
  [0, 0],
  [0.034, 0],
  [0.036, 0.004],
  [0.035, 0.012],
  [0.03, 0.021],
  [0.022, 0.028],
  [0.013, 0.032],
  [0.007, 0.034],
  [0, 0.035],
];

/** Origin at the foot of the tower; the nave runs east along +x. */
export function cathedral(): THREE.Group {
  const g = new THREE.Group();
  const W = 0.13;
  const H = 0.24;
  const front = new THREE.MeshStandardMaterial({ map: towerFace(true, 3), roughness: 0.9 });
  const side = new THREE.MeshStandardMaterial({ map: towerFace(false, 4), roughness: 0.9 });
  const brickTop = std('#8a3d2b');
  // faces: +x, -x, +y, -y, +z, -z ; the west face (-x) and the south face (+z) have portals
  const tower = mesh(new THREE.BoxGeometry(W, H, W), [side, front, brickTop, brickTop, front, side]);
  tower.position.y = H / 2;
  g.add(tower);

  // steep slate skirt, from the full tower to the narrow clock stage
  const U = 0.062;
  const skirtH = 0.06;
  const sl = slate();
  sl.repeat.set(4, 2);
  const slateMat = new THREE.MeshStandardMaterial({ map: sl, roughness: 0.6, metalness: 0.1 });
  const skirt = mesh(new THREE.CylinderGeometry((U / 2) * Math.SQRT2, (W / 2) * Math.SQRT2 + 0.012, skirtH, 4, 1, true), slateMat);
  skirt.rotation.y = Math.PI / 4;
  skirt.position.y = H + skirtH / 2;
  g.add(skirt);
  const eave = mesh(new THREE.CylinderGeometry((W / 2) * Math.SQRT2 + 0.004, (W / 2) * Math.SQRT2 + 0.014, 0.008, 4, 1, true), SNOW);
  eave.rotation.y = Math.PI / 4;
  eave.position.y = H + 0.003;
  g.add(eave);

  // square clock stage, clocks on all four sides
  const SH = 0.062;
  const clock = new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.85 });
  const stage = mesh(new THREE.BoxGeometry(U, SH, U), [clock, clock, brickTop, brickTop, clock, clock]);
  const stageY = H + skirtH - 0.024;
  stage.position.y = stageY + SH / 2;
  g.add(stage);
  const cornice = mesh(new THREE.BoxGeometry(U + 0.008, 0.005, U + 0.008), std('#b76a4a'));
  cornice.position.y = stageY + SH;
  g.add(cornice);
  const corniceSnow = mesh(new THREE.BoxGeometry(U + 0.006, 0.0015, U + 0.006), SNOW);
  corniceSnow.position.y = stageY + SH + 0.003;
  g.add(corniceSnow);

  // silver bell dome
  const silver = std('#c6ccd3', { metalness: 0.85, roughness: 0.28, flatShading: true });
  const domeY = stageY + SH + 0.003;
  const dome = mesh(new THREE.LatheGeometry(BELL.map(([r, y]) => new THREE.Vector2(r, y)), 12), silver);
  dome.position.y = domeY;
  g.add(dome);
  const domeSnow = mesh(
    new THREE.LatheGeometry(
      [
        [0.0362, 0.006],
        [0.0356, 0.012],
        [0.031, 0.02],
      ].map(([r, y]) => new THREE.Vector2(r!, y!)),
      12,
    ),
    SNOW,
  );
  domeSnow.position.y = domeY;
  g.add(domeSnow);

  // open lantern, small cap, spire, ball and weathervane
  const lanY = domeY + 0.032;
  const ring = (r: number, y: number): void => {
    const d = mesh(new THREE.CylinderGeometry(r, r, 0.003, 12), silver);
    d.position.y = y;
    g.add(d);
  };
  ring(0.015, lanY);
  const col = new THREE.CylinderGeometry(0.0014, 0.0014, 0.022, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = mesh(col, silver);
    p.position.set(Math.cos(a) * 0.012, lanY + 0.012, Math.sin(a) * 0.012);
    g.add(p);
  }
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.018, 10),
    new THREE.MeshStandardMaterial({ color: '#ffdca0', emissive: '#ffb85a', emissiveIntensity: 3 }),
  );
  glow.position.y = lanY + 0.012;
  g.add(glow);
  ring(0.016, lanY + 0.024);
  const cap = mesh(new THREE.LatheGeometry(BELL.map(([r, y]) => new THREE.Vector2(r * 0.42, y * 0.5)), 12), silver);
  cap.position.y = lanY + 0.025;
  g.add(cap);
  const spire = mesh(new THREE.ConeGeometry(0.0025, 0.03, 6), silver);
  spire.position.y = lanY + 0.055;
  g.add(spire);
  const gold = std('#e3b450', { metalness: 1, roughness: 0.25 });
  const ball = mesh(new THREE.SphereGeometry(0.0035, 8, 6), gold);
  ball.position.y = lanY + 0.046;
  g.add(ball);
  const vane = mesh(new THREE.BoxGeometry(0.012, 0.005, 0.001), gold);
  vane.position.set(0.004, lanY + 0.07, 0);
  g.add(vane);

  // nave: brick walls, tall three-light windows, the big steep red roof
  const L = 0.32;
  const NH = 0.065;
  const D = 0.16;
  const wall = naveWall(L, NH);
  const naveMat = new THREE.MeshStandardMaterial({ map: wall.map, emissiveMap: wall.emissive, emissive: '#fff', emissiveIntensity: 1.6, roughness: 0.9 });
  const nave = mesh(new THREE.BoxGeometry(L, NH, D), [brickTop, brickTop, brickTop, brickTop, naveMat, naveMat]);
  const nx = W / 2 + L / 2 - 0.004;
  nave.position.set(nx, NH / 2, 0);
  g.add(nave);
  const roof = longRoof(L, D, 0.088, tiles(12), '#8a3d2b');
  roof.position.set(nx, NH, 0);
  g.add(roof);
  for (let i = 0; i <= 6; i++) {
    for (const sz of [-1, 1]) {
      const b = mesh(new THREE.BoxGeometry(0.012, NH * 0.85, 0.016), brickTop);
      b.position.set(W / 2 + (L * i) / 6 - 0.004, (NH * 0.85) / 2, sz * (D / 2 + 0.007));
      g.add(b);
    }
  }
  // polygonal apse with a hipped red roof
  const apseR = D / 2;
  const apse = mesh(new THREE.CylinderGeometry(apseR, apseR, NH, 6, 1, true, 0, Math.PI), naveMat);
  apse.position.set(W / 2 + L - 0.004, NH / 2, 0);
  g.add(apse);
  const apseRoofMat = new THREE.MeshStandardMaterial({ map: tiles(13), roughness: 0.75 });
  const apseRoof = mesh(new THREE.ConeGeometry(apseR + 0.008, 0.088, 6, 1, true, 0, Math.PI), apseRoofMat);
  apseRoof.position.set(W / 2 + L - 0.004, NH + 0.044, 0);
  g.add(apseRoof);
  g.scale.setScalar(1.25);
  return g;
}
