// Character colours. Kenney's mini characters share one 512px palette texture; skin tones live
// in a known band (x < 256, 256 <= y < 384), so we hue-shift everything else to recolour
// outfits and hair without touching skin.
import * as THREE from 'three';

const cache = new Map();
let base = null;

function shiftHue(r, g, b, deg, satBoost) {
  const c = new THREE.Color(r / 255, g / 255, b / 255), hsl = {};
  c.getHSL(hsl);
  if (hsl.s < 0.12) return [r, g, b];          // keep greys, black and white
  c.setHSL((hsl.h + deg / 360) % 1, Math.min(1, hsl.s * satBoost), hsl.l);
  return [c.r * 255, c.g * 255, c.b * 255];
}

export function outfitTexture(srcTexture, hue, sat = 1) {
  const key = hue + '|' + sat;
  if (cache.has(key)) return cache.get(key);
  const img = srcTexture.image;
  if (!base) {
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const x = cv.getContext('2d'); x.drawImage(img, 0, 0); base = x.getImageData(0, 0, cv.width, cv.height);
  }
  const out = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height), d = out.data, w = base.width, h = base.height;
  const memo = new Map();   // the atlas has few distinct colours
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x < w / 2 && y >= h / 2 && y < h * 3 / 4) continue;   // skin band
    const i = (y * w + x) * 4, k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    let c = memo.get(k);
    if (!c) { c = shiftHue(d[i], d[i + 1], d[i + 2], hue, sat); memo.set(k, c); }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.flipY = srcTexture.flipY; t.colorSpace = srcTexture.colorSpace; t.magFilter = srcTexture.magFilter; t.minFilter = srcTexture.minFilter;
  cache.set(key, t);
  return t;
}

// Recolour a spawned character in place (clones its material so others are untouched).
export function paintCharacter(obj, hue, sat = 1) {
  obj.traverse(m => {
    if (!m.isMesh || !m.material.map) return;
    const src = m.userData.srcMap ?? m.material.map;
    m.userData.srcMap = src;
    m.material = m.material.clone();
    m.material.map = hue === 0 && sat === 1 ? src : outfitTexture(src, hue, sat);
  });
}
