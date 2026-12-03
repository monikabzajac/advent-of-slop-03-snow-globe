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
function cumulus(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, seed: number): void {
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
  c.fillStyle = '#a9a3cd';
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
  layer('#d8cde6', 0.14, -0.2, 0.86);
  layer('#f3e8ef', 0.24, -0.32, 0.66);
  layer('#fff8ef', 0.32, -0.42, 0.42);
  // warm light bouncing off the bottom
  const g = c.createLinearGradient(0, base - 70 * s, 0, base);
  g.addColorStop(0, 'rgba(250,190,170,0)');
  g.addColorStop(1, 'rgba(250,190,170,0.55)');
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
