// Hand-painted pieces for the Ghibli version: the dusk sky with towering clouds, the honey wood of the base,
// the enamel plaque, and the glass drawn the way anime draws glass.
import * as THREE from 'three';
import { rng, toTexture } from '../textures';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (c === null) throw new Error('No 2D canvas');
  return [cv, c];
}

/** A towering cumulus: lavender shadow body, lit layers heaped towards the sun (right), a warm rim underneath. */
interface CloudPalette {
  body: string;
  lit: [string, string, string];
  under: string;
}
const DUSK: CloudPalette = { body: '#a9a3cd', lit: ['#d8cde6', '#f3e8ef', '#fff8ef'], under: '250,190,170' };
const MOONLIT: CloudPalette = { body: '#3d4a8c', lit: ['#5f6fb0', '#8f9fd6', '#d6e0ff'], under: '190,140,220' };

function cumulus(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, seed: number, pal: CloudPalette = DUSK): void {
  const r = rng(seed);
  const puffs: [number, number, number][] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    // a mound: wide at the base, heaped in the middle
    const spread = (1 - t * 0.75) * 260 * s;
    const x = cx + (r() - 0.5) * 2 * spread;
    const y = cy - t * 240 * s - r() * 40 * s;
    const rad = (50 + r() * 70) * s * (1 - t * 0.35);
    puffs.push([x, y, rad]);
  }
  const base = cy + 30 * s;
  const body = new Path2D();
  for (const [x, y, rad] of puffs) {
    body.moveTo(x + rad, y);
    body.arc(x, y, rad, 0, Math.PI * 2);
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, c.canvas.width, base);
  c.clip();
  c.fillStyle = pal.body;
  c.fill(body);
  c.clip(body);
  const layer = (col: string, dx: number, dy: number, k: number): void => {
    c.fillStyle = col;
    c.beginPath();
    for (const [x, y, rad] of puffs) {
      c.moveTo(x + dx * rad + rad * k, y + dy * rad);
      c.arc(x + dx * rad, y + dy * rad, rad * k, 0, Math.PI * 2);
    }
    c.fill();
  };
  layer(pal.lit[0], 0.14, -0.2, 0.86);
  layer(pal.lit[1], 0.24, -0.32, 0.66);
  layer(pal.lit[2], 0.32, -0.42, 0.42);
  // warm light bouncing off the bottom
  const g = c.createLinearGradient(0, base - 70 * s, 0, base);
  g.addColorStop(0, `rgba(${pal.under},0)`);
  g.addColorStop(1, `rgba(${pal.under},0.55)`);
  c.fillStyle = g;
  c.fillRect(0, base - 70 * s, c.canvas.width, 70 * s);
  c.restore();
}

function ridge(c: CanvasRenderingContext2D, W: number, y0: number, amp: number, col: string, seed: number, trees: boolean): void {
  const r = rng(seed);
  const pts: [number, number][] = [];
  const ph = r() * 10;
  for (let x = -20; x <= W + 20; x += 16) {
    const y = y0 - Math.sin(x * 0.0021 + ph) * amp - Math.sin(x * 0.0057 + ph * 2) * amp * 0.4;
    pts.push([x, y]);
  }
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-20, c.canvas.height);
  for (const [x, y] of pts) c.lineTo(x, y);
  c.lineTo(W + 20, c.canvas.height);
  c.fill();
  if (!trees) {
    // snow on the crest
    c.strokeStyle = 'rgba(250,246,255,0.75)';
    c.lineWidth = 5;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y + 2) : c.moveTo(x, y + 2)));
    c.stroke();
    return;
  }
  for (const [x, y] of pts) {
    if (r() < 0.25) continue;
    const h = 22 + r() * 30;
    const w = h * 0.42;
    const tx = x + (r() - 0.5) * 14;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(tx - w, y + 6);
    c.lineTo(tx, y - h);
    c.lineTo(tx + w, y + 6);
    c.fill();
    c.fillStyle = 'rgba(245,242,255,0.55)';
    c.beginPath();
    c.moveTo(tx - w * 0.35, y - h * 0.55);
    c.lineTo(tx, y - h);
    c.lineTo(tx + w * 0.2, y - h * 0.6);
    c.fill();
  }
}

/** A four-pointed twinkle, the way stars are drawn in animation. */
function sparkle(c: CanvasRenderingContext2D, x: number, y: number, s: number, a: number): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = `rgba(255,252,235,${a})`;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI * 2;
    c.lineTo(Math.cos(t) * s, Math.sin(t) * s);
    c.lineTo(Math.cos(t + Math.PI / 4) * s * 0.18, Math.sin(t + Math.PI / 4) * s * 0.18);
  }
  c.fill();
  const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.9);
  g.addColorStop(0, `rgba(255,250,220,${a * 0.6})`);
  g.addColorStop(1, 'rgba(255,250,220,0)');
  c.fillStyle = g;
  c.fillRect(-s, -s, s * 2, s * 2);
  c.restore();
}

/** One curtain of the northern lights: soft vertical rays hanging from a wavy line. */
function aurora(c: CanvasRenderingContext2D, W: number, y0: number, amp: number, len: number, hue: [string, string], seed: number): void {
  const r = rng(seed);
  const ph = r() * 10;
  // draw the rays sharp on a helper canvas, then blur the whole curtain once (a blur per ray is very slow)
  const [hv, h] = canvas(c.canvas.width, c.canvas.height);
  for (let x = -40; x < W + 40; x += 5) {
    const y = y0 + Math.sin(x * 0.0024 + ph) * amp + Math.sin(x * 0.0071 + ph * 3) * amp * 0.3;
    const l = len * (0.55 + 0.45 * Math.sin(x * 0.013 + ph * 2) * Math.sin(x * 0.0031 + ph)) * (0.7 + r() * 0.3);
    const a = 0.13 + 0.16 * Math.max(0, Math.sin(x * 0.004 + ph * 1.7));
    const g = c.createLinearGradient(0, y - l * 0.15, 0, y + l);
    g.addColorStop(0, `rgba(${hue[1]},0)`);
    g.addColorStop(0.12, `rgba(${hue[0]},${a * 1.6})`);
    g.addColorStop(0.45, `rgba(${hue[0]},${a})`);
    g.addColorStop(1, `rgba(${hue[1]},0)`);
    h.fillStyle = g;
    h.fillRect(x, y - l * 0.15, 6, l * 1.15);
  }
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.filter = 'blur(6px)';
  c.drawImage(hv, 0, 0);
  c.restore();
}

/** A snowy ridge with pines heavy with snow and, here and there, a cottage with a lit window. */
function winterRidge(c: CanvasRenderingContext2D, W: number, y0: number, amp: number, snow: string, shade: string, pineCol: string, k: number, seed: number, cottages: number): void {
  const r = rng(seed);
  const ph = r() * 10;
  const yAt = (x: number): number => y0 - Math.sin(x * 0.0019 + ph) * amp - Math.sin(x * 0.0053 + ph * 2) * amp * 0.35;
  const H = c.canvas.height;
  // the snowy slope, with a cool shadow down one side of each swell
  c.fillStyle = snow;
  c.beginPath();
  c.moveTo(-20, H);
  for (let x = -20; x <= W + 20; x += 12) c.lineTo(x, yAt(x));
  c.lineTo(W + 20, H);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade;
  for (let x = -20; x <= W + 20; x += 12) {
    const slope = yAt(x + 6) - yAt(x - 6);
    if (slope > 0) c.fillRect(x, yAt(x), 12, 40 * k + slope * 6);
  }
  c.restore();
  // cottages
  for (let i = 0; i < cottages; i++) {
    const x = W * (0.08 + r() * 0.84);
    const y = yAt(x) + 4;
    const w = (26 + r() * 12) * k;
    const h = w * 0.7;
    c.fillStyle = '#3a3566';
    c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = '#f4f6ff';
    c.beginPath();
    c.moveTo(x - w * 0.66, y - h + 2);
    c.lineTo(x, y - h - w * 0.55);
    c.lineTo(x + w * 0.66, y - h + 2);
    c.fill();
    const glow = c.createRadialGradient(x, y - h * 0.45, 0, x, y - h * 0.45, w * 1.4);
    glow.addColorStop(0, 'rgba(255,200,110,0.5)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = glow;
    c.fillRect(x - w * 1.5, y - h * 2, w * 3, h * 3);
    c.fillStyle = '#ffd27a';
    c.fillRect(x - w * 0.22, y - h * 0.65, w * 0.18, h * 0.3);
    c.fillRect(x + w * 0.06, y - h * 0.65, w * 0.18, h * 0.3);
    // chimney smoke
    c.strokeStyle = 'rgba(210,215,245,0.35)';
    c.lineWidth = 3 * k;
    c.beginPath();
    c.moveTo(x + w * 0.25, y - h - w * 0.3);
    c.bezierCurveTo(x + w * 0.1, y - h - w, x + w * 0.6, y - h - w * 1.4, x + w * 0.3, y - h - w * 2.2);
    c.stroke();
  }
  // pines, heavy with snow
  for (let x = -20; x <= W + 20; x += 18 * k) {
    if (r() < 0.45) continue;
    const ph2 = r();
    const h = (30 + ph2 * 44) * k;
    const w = h * 0.36;
    const tx = x + (r() - 0.5) * 12 * k;
    const ty = yAt(tx) + 6 * k;
    for (let t = 0; t < 3; t++) {
      const ww = w * (1 - t * 0.27);
      const yy = ty - t * h * 0.28;
      const hh = h * 0.5;
      c.fillStyle = pineCol;
      c.beginPath();
      c.moveTo(tx - ww, yy);
      c.lineTo(tx, yy - hh);
      c.lineTo(tx + ww, yy);
      c.fill();
      c.fillStyle = snow;
      c.beginPath();
      c.moveTo(tx - ww * 0.92, yy - 1);
      c.quadraticCurveTo(tx - ww * 0.3, yy - hh * 0.35, tx, yy - hh);
      c.quadraticCurveTo(tx - ww * 0.05, yy - hh * 0.45, tx + ww * 0.2, yy - hh * 0.3);
      c.quadraticCurveTo(tx - ww * 0.3, yy - hh * 0.15, tx - ww * 0.92, yy - 1);
      c.fill();
    }
  }
}

/** A winter night: deep blue sky, a big moon, the northern lights, moonlit clouds, snowy hills with cottages, and a snowbank in front for the globe to sit in. */
export function winterNightTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1280;
  const [cv, c] = canvas(W, H);
  const g = c.createLinearGradient(0, 0, 0, H * 0.8);
  g.addColorStop(0, '#0f1440');
  g.addColorStop(0.35, '#22307a');
  g.addColorStop(0.68, '#4a5fb0');
  g.addColorStop(0.88, '#8c8fd2');
  g.addColorStop(1, '#c7a9df');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const r = rng(33);
  // stars, some of them drawn as twinkles
  for (let i = 0; i < 420; i++) {
    const y = r() * H * 0.62;
    const a = (1 - y / (H * 0.62)) * (0.25 + r() * 0.75);
    const s = 0.8 + r() * 2;
    c.fillStyle = `rgba(255,255,245,${a})`;
    c.beginPath();
    c.arc(r() * W, y, s, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 26; i++) sparkle(c, r() * W, r() * H * 0.5, 7 + r() * 14, 0.55 + r() * 0.4);
  // northern lights
  aurora(c, W, H * 0.16, 70, 320, ['120,255,190', '80,200,255'], 4);
  aurora(c, W, H * 0.24, 50, 240, ['150,120,255', '255,140,220'], 9);
  aurora(c, W, H * 0.1, 40, 200, ['90,240,210', '120,160,255'], 15);
  // the moon, with a halo
  const mx = W * 0.8;
  const my = H * 0.2;
  const halo = c.createRadialGradient(mx, my, 40, mx, my, 360);
  halo.addColorStop(0, 'rgba(235,240,255,0.55)');
  halo.addColorStop(0.3, 'rgba(190,200,255,0.18)');
  halo.addColorStop(1, 'rgba(190,200,255,0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff8e2';
  c.beginPath();
  c.arc(mx, my, 62, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(220,210,190,0.45)';
  for (const [dx, dy, rr] of [
    [-18, -12, 14],
    [16, 10, 10],
    [-4, 24, 8],
    [22, -20, 6],
  ] as const) {
    c.beginPath();
    c.arc(mx + dx, my + dy, rr, 0, Math.PI * 2);
    c.fill();
  }
  // moonlit clouds low over the hills
  c.filter = 'blur(1.2px)';
  cumulus(c, W * 0.12, H * 0.66, 0.9, 3, MOONLIT);
  cumulus(c, W * 0.9, H * 0.64, 0.75, 8, MOONLIT);
  cumulus(c, W * 0.55, H * 0.7, 0.45, 5, MOONLIT);
  c.filter = 'none';
  // hills, far to near
  winterRidge(c, W, H * 0.7, 30, '#b9c3ee', '#9aa4dc', '#4a5596', 0.6, 2, 3);
  winterRidge(c, W, H * 0.75, 22, '#d6defa', '#a9b3e6', '#34407e', 0.85, 4, 2);
  winterRidge(c, W, H * 0.8, 14, '#eef2ff', '#b8c1ee', '#24305f', 1.1, 6, 0);
  // the snowbank in front, with glittering crystals
  const sg = c.createLinearGradient(0, H * 0.8, 0, H);
  sg.addColorStop(0, '#eef2ff');
  sg.addColorStop(0.3, '#cfd7fa');
  sg.addColorStop(1, '#8e98d6');
  c.fillStyle = sg;
  c.beginPath();
  c.moveTo(0, H * 0.83);
  c.bezierCurveTo(W * 0.3, H * 0.8, W * 0.7, H * 0.85, W, H * 0.82);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  for (let i = 0; i < 90; i++) sparkle(c, r() * W, H * (0.84 + r() * 0.16), 3 + r() * 7, 0.5 + r() * 0.5);
  return toTexture(cv);
}

/** Dusk over snowy hills, towering clouds caught by the low sun, a wooden table in front. */
export function skyTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1280;
  const [cv, c] = canvas(W, H);
  const g = c.createLinearGradient(0, 0, 0, H * 0.78);
  g.addColorStop(0, '#2f5ea8');
  g.addColorStop(0.35, '#5f97d6');
  g.addColorStop(0.62, '#b9cfe8');
  g.addColorStop(0.8, '#f6d2bd');
  g.addColorStop(1, '#f7b8a2');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.84, H * 0.66, 10, W * 0.84, H * 0.66, W * 0.45);
  sun.addColorStop(0, 'rgba(255,236,190,0.9)');
  sun.addColorStop(0.25, 'rgba(255,210,170,0.35)');
  sun.addColorStop(1, 'rgba(255,200,170,0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, W, H);
  const r = rng(21);
  // first stars
  for (let i = 0; i < 70; i++) {
    const y = r() * H * 0.3;
    c.fillStyle = `rgba(255,255,240,${(1 - y / (H * 0.3)) * (0.3 + r() * 0.6)})`;
    const s = 1 + r() * 2.2;
    c.fillRect(r() * W, y, s, s);
  }
  c.filter = 'blur(1.2px)';
  cumulus(c, W * 0.14, H * 0.6, 1.25, 3);
  cumulus(c, W * 0.88, H * 0.55, 1.05, 8);
  cumulus(c, W * 0.5, H * 0.66, 0.6, 5);
  cumulus(c, W * 0.33, H * 0.7, 0.42, 13);
  cumulus(c, W * 0.7, H * 0.71, 0.38, 17);
  c.filter = 'none';
  ridge(c, W, H * 0.73, 26, '#9fb0d6', 2, false);
  ridge(c, W, H * 0.765, 18, '#7f97c2', 4, true);
  ridge(c, W, H * 0.8, 12, '#5f7aa6', 6, true);
  // the table
  const tg = c.createLinearGradient(0, H * 0.8, 0, H);
  tg.addColorStop(0, '#c58a5c');
  tg.addColorStop(0.08, '#a86d45');
  tg.addColorStop(1, '#5e3a26');
  c.fillStyle = tg;
  c.fillRect(0, H * 0.8, W, H * 0.2);
  c.fillStyle = 'rgba(255,225,190,0.55)';
  c.fillRect(0, H * 0.8, W, 5);
  c.strokeStyle = 'rgba(70,40,25,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = H * 0.82 + i * 26 + r() * 8;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(W * 0.3, y + r() * 10 - 5, W * 0.7, y + r() * 10 - 5, W, y);
    c.stroke();
  }
  return toTexture(cv);
}

/** Honey-coloured turned wood with broad painted grain. */
export function honeyWood(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const [cv, c] = canvas(W, H);
  const r = rng(5);
  c.fillStyle = '#b97a45';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    const y0 = r() * H;
    const amp = 2 + r() * 6;
    const fr = 0.002 + r() * 0.004;
    c.strokeStyle = r() < 0.5 ? `rgba(120,62,30,${0.15 + r() * 0.2})` : `rgba(235,175,110,${0.12 + r() * 0.2})`;
    c.lineWidth = 2 + r() * 6;
    c.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = y0 + Math.sin(x * fr + i) * amp;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  const t = toTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

const FONT = '"Fraunces Variable", Georgia, serif';

/** Cream enamel plaque with deep teal lettering and two sprigs of holly. Repaints when the font arrives. */
export function enamelPlaque(): THREE.CanvasTexture {
  const W = 1600;
  const H = 340;
  const [cv, c] = canvas(W, H);
  const t = toTexture(cv);
  const holly = (x: number, y: number, flip: number): void => {
    c.save();
    c.translate(x, y);
    c.scale(flip, 1);
    for (const [a, len] of [
      [-0.5, 70],
      [0.35, 62],
      [-1.3, 54],
    ] as const) {
      c.save();
      c.rotate(a);
      c.fillStyle = '#2f7a52';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(len * 0.5, -22, len, 0);
      c.quadraticCurveTo(len * 0.5, 22, 0, 0);
      c.fill();
      c.strokeStyle = '#a7d8b0';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(4, 0);
      c.lineTo(len - 6, 0);
      c.stroke();
      c.restore();
    }
    for (const [bx, by] of [
      [-4, 8],
      [10, 14],
      [2, 22],
    ] as const) {
      c.fillStyle = '#d6303c';
      c.beginPath();
      c.arc(bx, by, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.7)';
      c.beginPath();
      c.arc(bx - 3, by - 3, 3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };
  const paint = (): void => {
    c.fillStyle = '#f4e7c6';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#2d6c6a';
    c.lineWidth = 8;
    c.beginPath();
    c.roundRect(22, 22, W - 44, H - 44, 40);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(40, 40, W - 80, H - 80, 28);
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#123a52';
    c.font = `800 128px ${FONT}`;
    c.fillText('Gorzów Wielkopolski', W / 2, H * 0.42);
    c.fillStyle = '#b8402c';
    c.font = `italic 600 66px ${FONT}`;
    c.fillText('pozdrowienia znad Warty', W / 2, H * 0.75);
    holly(150, H / 2, 1);
    holly(W - 150, H / 2, -1);
    t.needsUpdate = true;
  };
  paint();
  void Promise.all([
    document.fonts.load(`800 128px ${FONT}`, 'Gorzów'),
    document.fonts.load(`italic 600 66px ${FONT}`, 'pozdrowienia'),
  ]).then(paint);
  return t;
}

const glassVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const glassFrag = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  float band(float x, float a, float b, float soft) { return smoothstep(a - soft, a, x) * (1.0 - smoothstep(b, b + soft, x)); }
  void main() {
    vec3 n = normalize(vN);
    float f = 1.0 - max(dot(n, normalize(vV)), 0.0);
    float ang = atan(n.y, n.x);
    // a pale blue rim and a crisp ink outline at the very edge
    float rim = smoothstep(0.45, 0.95, f);
    float line = smoothstep(0.93, 0.975, f);
    // painted highlights: a long curved stripe upper left, a short one beside it, a soft one lower right
    float s1 = band(f, 0.55, 0.68, 0.02) * band(ang, 1.75, 2.75, 0.08);
    float s2 = band(f, 0.74, 0.8, 0.015) * band(ang, 2.0, 2.35, 0.05);
    float s3 = band(f, 0.6, 0.75, 0.05) * band(ang, -1.25, -0.55, 0.15) * 0.45;
    // a small four-paned window glint
    vec2 q = n.xy - vec2(-0.5, 0.46);
    float win = (1.0 - smoothstep(0.045, 0.052, abs(q.x))) * (1.0 - smoothstep(0.06, 0.067, abs(q.y)));
    win *= smoothstep(0.004, 0.008, abs(q.x)) * smoothstep(0.004, 0.008, abs(q.y));
    float hi = max(max(s1, s2), max(s3, win * 0.6));
    vec3 col = mix(vec3(0.78, 0.9, 1.0), vec3(1.0), hi);
    float a = 0.04 + rim * 0.22 + hi * 0.85;
    col = mix(col, vec3(0.22, 0.3, 0.45), line);
    a = max(a, line * 0.8);
    gl_FragColor = vec4(col, a);
  }
`;

export function animeGlass(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      vertexShader: glassVert,
      fragmentShader: glassFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
  m.renderOrder = 5;
  return m;
}
