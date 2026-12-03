// Small painted textures, drawn on canvases at start-up: facades, the tram, the plaque, the wooden base.
import * as THREE from 'three';

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (ctx === null) throw new Error('No 2D canvas');
  return [cv, ctx];
}

export function toTexture(cv: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export interface Painted {
  map: THREE.Texture;
  emissive: THREE.Texture;
}

export interface FacadeOptions {
  w: number;
  h: number;
  wall: string;
  floors: number;
  cols: number;
  lit: number;
  seed: number;
  door?: boolean;
  brick?: boolean;
  timber?: boolean;
  gothic?: boolean;
  stained?: boolean;
}

const WARM = ['#ffd08a', '#ffc46b', '#ffe0a8', '#ffb35c'];
const STAINED = ['#ff4d6d', '#4dabff', '#ffd23f', '#7cff9e', '#c77dff'];

/** A facade painted twice: the colour map, and an emissive map where only lit windows glow. */
export function facade(o: FacadeOptions): Painted {
  const W = 256;
  const H = Math.max(64, Math.min(512, Math.round((W * o.h) / o.w)));
  const [cv, c] = canvas(W, H);
  const [ev, e] = canvas(W, H);
  const r = rng(o.seed);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  c.fillStyle = o.wall;
  c.fillRect(0, 0, W, H);

  if (o.brick) {
    const bh = 6;
    for (let y = 0; y < H; y += bh) {
      const off = (y / bh) % 2 ? 7 : 0;
      for (let x = -off; x < W; x += 14) {
        const k = 0.82 + r() * 0.3;
        c.fillStyle = `rgb(${Math.round(150 * k)},${Math.round(62 * k)},${Math.round(44 * k)})`;
        c.fillRect(x + 1, y + 1, 12, bh - 1.5);
      }
    }
  } else {
    // plaster grain
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.04})`;
      c.fillRect(r() * W, r() * H, 2, 2);
    }
  }

  const fh = H / o.floors;
  const cw = W / o.cols;

  if (o.timber) {
    c.strokeStyle = '#5a2418';
    c.lineWidth = 7;
    c.strokeRect(3, 3, W - 6, H - 6);
    for (let f = 1; f < o.floors; f++) {
      c.beginPath();
      c.moveTo(0, f * fh);
      c.lineTo(W, f * fh);
      c.stroke();
    }
    c.lineWidth = 5;
    for (let j = 0; j <= o.cols; j++) {
      c.beginPath();
      c.moveTo(j * cw, 0);
      c.lineTo(j * cw, H);
      c.stroke();
    }
    c.lineWidth = 4;
    for (let f = 0; f < o.floors; f++) {
      for (let j = 0; j < o.cols; j++) {
        if ((j + f) % 3 !== 1) continue;
        c.beginPath();
        c.moveTo(j * cw, f * fh);
        c.lineTo((j + 1) * cw, (f + 1) * fh);
        c.moveTo((j + 1) * cw, f * fh);
        c.lineTo(j * cw, (f + 1) * fh);
        c.stroke();
      }
    }
  }

  for (let f = 0; f < o.floors; f++) {
    for (let j = 0; j < o.cols; j++) {
      const isDoor = o.door && f === o.floors - 1 && j === Math.floor(o.cols / 2);
      const ww = cw * (o.gothic ? 0.42 : o.timber ? 0.38 : 0.44);
      const wh = fh * (o.gothic ? 0.72 : 0.5);
      const x = j * cw + (cw - ww) / 2;
      const y = f * fh + (fh - wh) * (o.gothic ? 0.45 : 0.42);
      if (isDoor) {
        c.fillStyle = '#4a2c1c';
        const dh = fh * 0.7;
        c.beginPath();
        c.moveTo(x, H);
        c.lineTo(x, H - dh + ww / 2);
        c.arc(x + ww / 2, H - dh + ww / 2, ww / 2, Math.PI, 0);
        c.lineTo(x + ww, H);
        c.fill();
        e.fillStyle = 'rgba(255,190,110,0.35)';
        e.fillRect(x + ww * 0.3, H - dh * 0.6, ww * 0.4, 4);
        continue;
      }
      const lit = r() < o.lit;
      const path = (ctx: CanvasRenderingContext2D): void => {
        ctx.beginPath();
        if (o.gothic) {
          ctx.moveTo(x, y + wh);
          ctx.lineTo(x, y + ww * 0.6);
          ctx.quadraticCurveTo(x, y, x + ww / 2, y - ww * 0.15);
          ctx.quadraticCurveTo(x + ww, y, x + ww, y + ww * 0.6);
          ctx.lineTo(x + ww, y + wh);
        } else {
          ctx.rect(x, y, ww, wh);
        }
        ctx.closePath();
      };
      // frame
      c.fillStyle = o.brick ? '#d9c7a8' : 'rgba(255,255,255,0.85)';
      c.save();
      c.translate(0, 0);
      path(c);
      c.lineWidth = 6;
      c.strokeStyle = c.fillStyle;
      c.stroke();
      c.restore();
      if (o.stained) {
        c.fillStyle = '#2a1830';
        path(c);
        c.fill();
        e.save();
        path(e);
        e.clip();
        for (let k = 0; k < 18; k++) {
          e.fillStyle = pick(r, STAINED);
          e.globalAlpha = 0.85;
          e.fillRect(x + r() * ww - 4, y - 4 + r() * (wh + 4), 9, 11);
        }
        e.restore();
        c.save();
        path(c);
        c.clip();
        c.drawImage(ev, 0, 0);
        c.restore();
      } else if (lit) {
        const g = c.createLinearGradient(0, y, 0, y + wh);
        const col = pick(r, WARM);
        g.addColorStop(0, col);
        g.addColorStop(1, '#ff9a3c');
        c.fillStyle = g;
        path(c);
        c.fill();
        e.fillStyle = g;
        path(e);
        e.fill();
      } else {
        c.fillStyle = '#26303f';
        path(c);
        c.fill();
      }
      // mullions
      c.strokeStyle = 'rgba(40,25,20,0.8)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + ww / 2, y + (o.gothic ? 0 : 0));
      c.lineTo(x + ww / 2, y + wh);
      if (!o.gothic) {
        c.moveTo(x, y + wh * 0.45);
        c.lineTo(x + ww, y + wh * 0.45);
      }
      c.stroke();
      // snow on the sill
      c.fillStyle = '#f4f8ff';
      c.fillRect(x - 3, y + wh + 1, ww + 6, 3);
    }
  }
  return { map: toTexture(cv), emissive: toTexture(ev) };
}

/** A tram or train body, windows lit from inside. */
export function tramTexture(top = '#f2e7c9', bottom = '#c42a33', sign = '1  WIEPRZYCE', stripe = '#7d1520'): Painted {
  const W = 512;
  const H = 128;
  const [cv, c] = canvas(W, H);
  const [ev, e] = canvas(W, H);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  c.fillStyle = bottom;
  c.fillRect(0, 0, W, H);
  c.fillStyle = top;
  c.fillRect(0, H * 0.12, W, H * 0.52);
  c.fillStyle = stripe;
  c.fillRect(0, H * 0.7, W, 4);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = 14 + i * ((W - 28) / n);
    const w = (W - 28) / n - 8;
    const g = c.createLinearGradient(0, H * 0.18, 0, H * 0.58);
    g.addColorStop(0, '#ffe2a6');
    g.addColorStop(1, '#ffae55');
    c.fillStyle = g;
    c.fillRect(x, H * 0.18, w, H * 0.4);
    e.fillStyle = g;
    e.fillRect(x, H * 0.18, w, H * 0.4);
  }
  c.fillStyle = '#1b1b1f';
  c.fillRect(W / 2 - 24, H * 0.04, 48, 12);
  c.fillStyle = '#ffb000';
  c.font = 'bold 11px sans-serif';
  c.textAlign = 'center';
  c.fillText(sign, W / 2, H * 0.04 + 10);
  e.fillStyle = '#ffb000';
  e.font = c.font;
  e.textAlign = 'center';
  e.fillText(sign, W / 2, H * 0.04 + 10);
  return { map: toTexture(cv), emissive: toTexture(ev) };
}

/** Advertising boards around the speedway track, in the colours of Stal Gorzów. */
export function boardsTexture(): THREE.CanvasTexture {
  const [cv, c] = canvas(1024, 32);
  const words = ['STAL', 'GORZÓW', 'ŻUŻEL', 'STAL', '★', 'GORZÓW'];
  for (let i = 0; i < 12; i++) {
    const x = (i * 1024) / 12;
    const blue = i % 2 === 0;
    c.fillStyle = blue ? '#1f4fa8' : '#ffd21f';
    c.fillRect(x, 0, 1024 / 12, 32);
    c.fillStyle = blue ? '#ffd21f' : '#1f4fa8';
    c.font = 'bold 20px sans-serif';
    c.textAlign = 'center';
    c.fillText(words[i % words.length]!, x + 1024 / 24, 24);
  }
  const t = toTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function flagTexture(): THREE.CanvasTexture {
  const [cv, c] = canvas(128, 80);
  c.fillStyle = '#ffd21f';
  c.fillRect(0, 0, 128, 40);
  c.fillStyle = '#1f4fa8';
  c.fillRect(0, 40, 128, 40);
  c.fillStyle = '#1f4fa8';
  c.font = 'bold 26px sans-serif';
  c.textAlign = 'center';
  c.fillText('STAL', 64, 31);
  return toTexture(cv);
}

/** Dark wenge: near-black brown with fine, dense, straight grain and a few lighter streaks. */
export function woodTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const [cv, c] = canvas(W, H);
  const r = rng(7);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1810');
  g.addColorStop(0.5, '#331e14');
  g.addColorStop(1, '#24150d');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    const y0 = r() * H;
    const amp = 0.6 + r() * 2.4;
    const fr = 0.002 + r() * 0.006;
    const light = r() < 0.35;
    c.strokeStyle = light ? `rgba(150,98,62,${0.08 + r() * 0.16})` : `rgba(8,3,1,${0.15 + r() * 0.3})`;
    c.lineWidth = light ? 0.5 + r() * 1.4 : 0.4 + r() * 1.1;
    c.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = y0 + Math.sin(x * fr + i * 1.7) * amp;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  // golden pores
  for (let i = 0; i < 2500; i++) {
    c.fillStyle = `rgba(190,140,80,${0.05 + r() * 0.1})`;
    c.fillRect(r() * W, r() * H, 2 + r() * 6, 0.8);
  }
  const t = toTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** The brass plaque: engraved capitals, an italic line, and a little ornament. Repaints once the fonts load. */
export function plaqueTexture(): THREE.CanvasTexture {
  const W = 1600;
  const H = 340;
  const [cv, c] = canvas(W, H);
  const t = toTexture(cv);
  const engrave = (text: string, x: number, y: number): void => {
    c.fillStyle = 'rgba(255,246,214,0.85)';
    c.fillText(text, x, y + 2.5);
    c.fillStyle = 'rgba(60,36,6,0.9)';
    c.fillText(text, x, y - 1.5);
    c.fillStyle = '#5a3a0c';
    c.fillText(text, x, y);
  };
  const paint = (): void => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6e2a0');
    g.addColorStop(0.42, '#cfa24a');
    g.addColorStop(0.58, '#be8f36');
    g.addColorStop(1, '#ecd085');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const r = rng(3);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(255,255,255,${r() * 0.07})`;
      c.fillRect(0, r() * H, W, 1);
    }
    // double border with rounded corners
    c.strokeStyle = '#7a5216';
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(24, 24, W - 48, H - 48, 26);
    c.stroke();
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(38, 38, W - 76, H - 76, 18);
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = '600 104px Cinzel, Georgia, serif';
    engrave('GORZÓW WIELKOPOLSKI', W / 2, 178);
    c.font = 'italic 500 62px "Cormorant Garamond", Georgia, serif';
    engrave('pozdrowienia znad Warty', W / 2, 262);
    // ornaments either side of the italic line
    for (const sx of [-1, 1]) {
      const x = W / 2 + sx * 380;
      c.strokeStyle = '#6a4512';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - 70, 244);
      c.lineTo(x + 70, 244);
      c.stroke();
      c.save();
      c.translate(x + sx * 86, 244);
      for (let k = 0; k < 6; k++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, 13);
        c.moveTo(0, 8);
        c.lineTo(4, 12);
        c.moveTo(0, 8);
        c.lineTo(-4, 12);
        c.stroke();
      }
      c.restore();
    }
    t.needsUpdate = true;
  };
  paint();
  void Promise.all([
    document.fonts.load('600 104px Cinzel', 'GORZÓW'),
    document.fonts.load('italic 500 62px "Cormorant Garamond"', 'pozdrowienia'),
  ]).then(paint);
  return t;
}

/**
 * The room behind the globe: the illustrated Gorzów panorama, out of focus, with fairy-light bokeh and a table.
 * Paints a plain gradient at once and the panorama when it has loaded.
 */
export function backgroundTexture(panoramaUrl: string): THREE.CanvasTexture {
  const W = 1600;
  const H = 1000;
  const [cv, c] = canvas(W, H);
  const tex = toTexture(cv);
  const paint = (photo?: HTMLImageElement): void => {
    const g = c.createRadialGradient(W * 0.5, H * 0.42, 50, W * 0.5, H * 0.5, W * 0.75);
    g.addColorStop(0, '#2d2346');
    g.addColorStop(0.45, '#160f26');
    g.addColorStop(1, '#06050b');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (photo) {
      const s = (H * 0.92) / photo.height;
      const pw = photo.width * s;
      c.save();
      c.filter = 'blur(9px) saturate(1.1)';
      c.drawImage(photo, -pw * 0.17, -H * 0.02, pw, H * 0.92);
      c.restore();
      c.fillStyle = 'rgba(12,8,26,0.5)';
      c.fillRect(0, 0, W, H);
      const v = c.createRadialGradient(W * 0.5, H * 0.45, H * 0.2, W * 0.5, H * 0.5, W * 0.7);
      v.addColorStop(0, 'rgba(6,5,12,0)');
      v.addColorStop(1, 'rgba(6,5,12,0.75)');
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);
    }
    const r = rng(11);
    const cols = ['255,190,90', '255,120,100', '255,220,140', '150,200,255', '255,170,60'];
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const x = r() * W;
      const y = r() * H * 0.8;
      const dx = (x - W / 2) / W;
      const calm = Math.abs(dx) < 0.18 ? 0.35 : 1;
      const rad = 14 + r() * 60;
      const col = pick(r, cols);
      const a = (0.04 + r() * 0.12) * calm;
      const rg = c.createRadialGradient(x, y, rad * 0.55, x, y, rad);
      rg.addColorStop(0, `rgba(${col},${a})`);
      rg.addColorStop(0.85, `rgba(${col},${a * 0.8})`);
      rg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = rg;
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // a table, softly lit from above
    const tg = c.createLinearGradient(0, H * 0.78, 0, H);
    tg.addColorStop(0, 'rgba(70,40,25,0)');
    tg.addColorStop(0.15, 'rgba(70,40,25,0.7)');
    tg.addColorStop(1, 'rgba(25,14,9,0.97)');
    c.fillStyle = tg;
    c.fillRect(0, H * 0.78, W, H * 0.22);
    tex.needsUpdate = true;
  };
  paint();
  const img = new Image();
  img.onload = () => paint(img);
  img.src = panoramaUrl;
  return tex;
}

export function blobTexture(): THREE.CanvasTexture {
  const [cv, c] = canvas(256, 256);
  const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.7)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  return toTexture(cv, false);
}
