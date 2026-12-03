// Turns the miniature's standard materials into cel-shaded ones: three flat bands of light instead of a smooth
// falloff, colours nudged brighter and warmer, metals painted as flat colour (anime draws them that way).
import * as THREE from 'three';

export function gradientMap(): THREE.DataTexture {
  const steps = new Uint8Array([105, 175, 235, 255]);
  const t = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const hsl = { h: 0, s: 0, l: 0 };

function paintColour(c: THREE.Color, metal: number): THREE.Color {
  const out = c.clone();
  out.getHSL(hsl);
  // more saturated, a little lighter; metals lose their darkness since there is nothing to reflect
  out.setHSL(hsl.h, Math.min(1, hsl.s * 1.18), Math.min(0.95, hsl.l * (1.04 + metal * 0.25) + 0.01));
  return out;
}

export function toonify(root: THREE.Object3D, gradient: THREE.Texture): void {
  const cache = new Map<THREE.Material, THREE.Material>();
  const conv = (m: THREE.Material): THREE.Material => {
    const hit = cache.get(m);
    if (hit) return hit;
    let out: THREE.Material = m;
    if (m instanceof THREE.MeshStandardMaterial) {
      const t = new THREE.MeshToonMaterial({
        color: paintColour(m.color, m.metalness),
        map: m.map,
        gradientMap: gradient,
        emissive: m.emissive,
        emissiveMap: m.emissiveMap,
        emissiveIntensity: m.emissiveIntensity,
        alphaMap: m.alphaMap,
        alphaTest: m.alphaTest,
        transparent: m.transparent,
        opacity: m.opacity,
        side: m.side,
        depthWrite: m.depthWrite,
      });
      out = t;
    }
    cache.set(m, out);
    return out;
  };
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}
