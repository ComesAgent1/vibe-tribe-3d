// An HQ that wraps a room: a glass-fronted ground floor (the member's room is the lobby/office
// you walk into), office floors stacked above with window bands, a flat roof with plant
// machinery and an antenna, and the company name in big letters on the parapet.
// Step inside and the upper floors lift away and the walls drop to waist height.
import * as THREE from 'three';

const H = 4, T = 0.3;
const FRAMES = ['#2b3340', '#f4f1e9', '#3d4a5c', '#e9e4da', '#30343c', '#5b6b7c'];
const CLADS = ['#dfe7ee', '#f1e6d2', '#d9e3d4', '#e6ddef', '#efe2d6', '#d8e6ea'];

function bigName(text, color) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const x = cv.getContext('2d');
  x.clearRect(0, 0, 1024, 160); x.fillStyle = color; x.font = '900 112px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text.toUpperCase(), 512, 84, 990);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// building archetypes (chosen by the HQ's theme)
const ARCH = {
  tower:    { floors: 2, extra: 1, clad: '#dfe7ee', pattern: 'plain', windows: 'band', roof: 'helipad' },
  dome:     { floors: 1, clad: '#e9edf2', pattern: 'plain', windows: 'strip', roof: 'dome' },
  loft:     { floors: 1, clad: '#a4553f', pattern: 'brick', windows: 'arched', roof: 'watertower' },
  garden:   { floors: 1, clad: '#c08a5a', pattern: 'wood', windows: 'square', roof: 'garden' },
  classic:  { floors: 1, clad: '#efe3c8', pattern: 'plain', windows: 'tall', roof: 'pediment' },
  market:   { floors: 1, clad: 'accent', pattern: 'plain', windows: 'shop', roof: 'awnings' },
  gallery:  { floors: 1, clad: '#f6f3ee', pattern: 'plain', windows: 'wide', roof: 'sawtooth' },
  workshop: { floors: 1, clad: '#8a96a3', pattern: 'corrugated', windows: 'high', roof: 'chimneys' },
  cabin:    { floors: 1, clad: '#9a6a43', pattern: 'wood', windows: 'square', roof: 'gable' },
  glassbox: { floors: 2, clad: '#d6eef5', pattern: 'plain', windows: 'band', roof: 'terrace' },
};
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function canvasPlane(w, h, draw, pw, ph) { return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true })); }
function drawPattern(x, pattern, color, w, h) {
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  const dark = '#' + new THREE.Color(color).offsetHSL(0, 0, -0.1).getHexString();
  x.strokeStyle = dark; x.lineWidth = 2;
  if (pattern === 'brick') for (let r = 0; r < h / 12; r++) { x.beginPath(); x.moveTo(0, r * 12); x.lineTo(w, r * 12); x.stroke(); for (let c = 0; c < w / 24 + 1; c++) { const xx = c * 24 + (r % 2) * 12; x.beginPath(); x.moveTo(xx, r * 12); x.lineTo(xx, r * 12 + 12); x.stroke(); } }
  if (pattern === 'wood') for (let r = 0; r < h / 10; r++) { x.beginPath(); x.moveTo(0, r * 10); x.lineTo(w, r * 10); x.stroke(); }
  if (pattern === 'corrugated') for (let c = 0; c < w / 6; c++) { x.fillStyle = c % 2 ? dark : color; x.fillRect(c * 6, 0, 3, h); }
}
function patternTex(pattern, color) { const t = canvasTex(256, 128, (x, w, h) => drawPattern(x, pattern, color, w, h)); t.repeat.set(3, 2); return t; }
function facadeTex(A, clad, accent, frame) {
  return canvasTex(256, 64, (x, w, h) => {
    drawPattern(x, A.pattern, clad, w, h);
    const grad = x.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#d9f1fb'); grad.addColorStop(1, accent);
    x.fillStyle = grad; x.strokeStyle = frame; x.lineWidth = 3;
    const win = (xx, yy, ww, hh, arch) => { x.beginPath(); if (arch) { x.moveTo(xx, yy + hh); x.lineTo(xx, yy + ww / 2); x.arc(xx + ww / 2, yy + ww / 2, ww / 2, Math.PI, 0); x.lineTo(xx + ww, yy + hh); x.closePath(); } else x.rect(xx, yy, ww, hh); x.fill(); x.stroke(); };
    if (A.windows === 'band') { x.fillRect(0, 10, w, 42); x.fillStyle = frame; for (let i = 0; i <= 8; i++) x.fillRect(i * 32 - 1, 10, 3, 42); }
    if (A.windows === 'strip') { x.fillRect(0, 22, w, 18); x.strokeRect(0, 22, w, 18); }
    if (A.windows === 'arched') for (let i = 0; i < 4; i++) win(i * 64 + 16, 8, 32, 48, true);
    if (A.windows === 'square') for (let i = 0; i < 5; i++) win(i * 51 + 12, 14, 28, 28);
    if (A.windows === 'tall') for (let i = 0; i < 4; i++) win(i * 64 + 22, 6, 20, 52);
    if (A.windows === 'shop') for (let i = 0; i < 3; i++) win(i * 86 + 8, 12, 70, 40);
    if (A.windows === 'wide') for (let i = 0; i < 2; i++) win(i * 128 + 12, 12, 104, 36);
    if (A.windows === 'high') for (let i = 0; i < 6; i++) win(i * 43 + 8, 6, 26, 14);
  });
}

// opts: { size, seed, inner (Material for inside faces), sign (Texture), name, accent, floors }
export function createBuilding(parent, opts) {
  const W = opts.size, D = opts.size, seed = opts.seed || 0, hw = W / 2, hd = D / 2;
  const accent = opts.accent || '#F2C06B';
  const g = new THREE.Group(); parent.add(g);
  const frameCol = FRAMES[seed % FRAMES.length], clad = CLADS[(seed >> 2) % CLADS.length];
  const frame = new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.6 });
  const outer = new THREE.MeshStandardMaterial({ color: clad, roughness: 0.85 });
  const inner = opts.inner || new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: '#9fd3ea', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 });
  const pieces = [], colliders = [];

  const mats = innerFace => [0, 1, 2, 3, 4, 5].map(i => i === innerFace ? inner : outer);
  function piece(cx, cz, lx, lz, bottom, top, mat, solid = true) {
    const h = top - bottom; if (h <= 0.01 || lx <= 0.01 || lz <= 0.01) return null;
    const m = new THREE.Mesh(new THREE.BoxGeometry(lx, h, lz).translate(0, h / 2, 0), mat);
    m.position.set(cx, bottom, cz); m.castShadow = !mat.transparent; m.receiveShadow = true; m.userData = { bottom, h };
    g.add(m); pieces.push(m); if (solid && bottom < 1.2) colliders.push(m);
    return m;
  }
  // ---- ground floor: solid back + left walls (the room's own walls), glass front + right
  piece(0, -hd + T / 2, W, T, 0, H, mats(4));                         // back
  piece(-hw + T / 2, 0, T, D - 2 * T, 0, H, mats(0));                  // left
  const glassWall = (axis, fixed, from, to, door) => {
    const span = to - from, n = Math.round(span / 1.75);
    for (let k = 0; k < n; k++) {
      const a = from + k * span / n, b = a + span / n, mid = (a + b) / 2;
      const inDoor = door && Math.abs(mid) < 1.4;
      if (!inDoor) axis === 'x' ? piece(mid, fixed, b - a - 0.08, 0.08, 0.35, H - 0.25, glass) : piece(fixed, mid, 0.08, b - a - 0.08, 0.35, H - 0.25, glass);
      // sill + mullion (frame colour)
      if (!inDoor) axis === 'x' ? piece(mid, fixed, b - a, 0.22, 0, 0.35, frame) : piece(fixed, mid, 0.22, b - a, 0, 0.35, frame);
      axis === 'x' ? piece(a, fixed, 0.14, 0.24, 0, H, frame, false) : piece(fixed, a, 0.24, 0.14, 0, H, frame, false);
    }
    axis === 'x' ? piece(0, fixed, to - from, 0.26, H - 0.25, H, frame, false) : piece(fixed, 0, 0.26, to - from, H - 0.25, H, frame, false);
  };
  glassWall('x', hd - 0.12, -hw, hw, true);      // front, with the entrance
  glassWall('z', hw - 0.12, -hd + T, hd, false); // right side
  // entrance canopy in the company colour, plus the small name sign over the doors
  const canopy = piece(0, hd + 0.9, 4.2, 1.8, 3.15, 3.35, accentMat, false);
  if (opts.sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.8), new THREE.MeshBasicMaterial({ map: opts.sign })); s.position.set(0, 3.62, hd + 0.02); g.add(s); pieces.push(Object.assign(s, { userData: { bottom: 3.2, h: 0.8 } })); }

  // ---- upper floors + roof, shaped by the archetype (they lift away when you are inside)
  const upper = new THREE.Group(); upper.position.y = H; g.add(upper);
  const A = ARCH[opts.archetype] || ARCH.tower;
  const floors = (opts.floors || A.floors + (A.extra ? seed % (A.extra + 1) : 0)) + (opts.extraFloors || 0);   // founders get a few more
  const cladColor = A.clad === 'accent' ? new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), 0.55).getStyle() : A.clad;
  outer.color.set(cladColor); if (A.pattern !== 'plain') { outer.map = patternTex(A.pattern, cladColor); outer.color.set('#ffffff'); }
  const fac = facadeTex(A, cladColor, accent, frameCol); fac.repeat.set(3, 1);
  const facMat = new THREE.MeshStandardMaterial({ map: fac, roughness: 0.6 });
  const fh = 3.1;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; upper.add(m); return m; };
  for (let f = 0; f < floors; f++) {
    const inset = f === floors - 1 && floors > 2 ? 1.2 : 0.1;   // a tall building's top floor steps back
    add(new THREE.BoxGeometry(W - 2 * inset, fh, D - 2 * inset), [facMat, facMat, outer, outer, facMat, facMat], 0, f * fh + fh / 2, 0);
    add(new THREE.BoxGeometry(W - 2 * inset + 0.3, 0.22, D - 2 * inset + 0.3), frame, 0, f * fh, 0);
  }
  const roofY = floors * fh;
  add(new THREE.BoxGeometry(0.5, roofY, 0.5), accentMat, hw - 0.2, roofY / 2, hd - 0.2);   // accent stripe up one corner
  const grey = new THREE.MeshStandardMaterial({ color: '#9aa4ae' });
  add(new THREE.BoxGeometry(W - 0.4, 0.2, D - 0.4), frame, 0, roofY + 0.1, 0);
  if (A.roof === 'helipad') {
    const pad = canvasPlane(256, 256, (x, w) => { x.fillStyle = '#30343c'; x.beginPath(); x.arc(w / 2, w / 2, 124, 0, 7); x.fill(); x.strokeStyle = '#f2c06b'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, w / 2, 100, 0, 7); x.stroke(); x.fillStyle = '#f4f1e9'; x.font = '900 120px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', w / 2, w / 2 + 6); }, 9, 9);
    pad.rotation.x = -Math.PI / 2; pad.position.set(0, roofY + 0.22, -1.5); upper.add(pad);
    add(new THREE.CylinderGeometry(0.07, 0.1, 5, 6), frame, -5.5, roofY + 2.6, -5.5);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a4a' })); tip.position.set(-5.5, roofY + 5.2, -5.5); upper.add(tip);
  } else if (A.roof === 'dome') {
    add(new THREE.SphereGeometry(4.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#cfeaf7', transparent: true, opacity: 0.55, roughness: 0.1 }), 0, roofY + 0.2, -1);
    const ring = add(new THREE.TorusGeometry(4.6, 0.18, 6, 32), accentMat, 0, roofY + 0.3, -1); ring.rotation.x = Math.PI / 2;
    if (opts.spawn) for (const [x, z] of [[-5, 4], [5, 4]]) { const d = opts.spawn('satellite_dish'); d.position.set(x, roofY + 0.2, z); d.scale.setScalar(0.6); upper.add(d); }
  } else if (A.roof === 'watertower') {
    if (opts.spawn) { const t = opts.spawn('watertower'); t.position.set(-3.5, roofY + 0.2, -3); t.scale.setScalar(0.5); upper.add(t); }
    for (const x of [1, 3.6]) add(new THREE.BoxGeometry(2, 0.7, 3), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.6 }), x, roofY + 0.55, -2);
  } else if (A.roof === 'garden') {
    add(new THREE.BoxGeometry(W - 1.2, 0.3, D - 1.2), new THREE.MeshStandardMaterial({ color: '#8ccf6c' }), 0, roofY + 0.35, 0);
    if (opts.spawn) for (const [id, x, z, sc] of [['tree_small', -4, -3, 0.8], ['bush', -1.5, -4.5, 1.8], ['bush', 4.5, -1, 2], ['tree_small', 3.5, -4.5, 0.7], ['bush', -4.8, 1.5, 1.6]]) { const o = opts.spawn(id); o.position.set(x, roofY + 0.5, z); o.scale.setScalar(sc); upper.add(o); }
    for (const x of [-2, 1]) { const pnl = add(new THREE.BoxGeometry(2.4, 0.1, 1.6), new THREE.MeshStandardMaterial({ color: '#2b3f6b', metalness: 0.3, roughness: 0.3 }), x, roofY + 1, 2.2); pnl.rotation.x = -0.4; }
  } else if (A.roof === 'pediment') {
    // a classical portico: columns along the front (outside the door) and a pediment over the top
    for (const x of [-5.6, -3.4, 3.4, 5.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, H, 14).translate(0, H / 2, 0), outer); c.position.set(x, 0, hd + 0.9); c.castShadow = true; c.userData = { bottom: 0, h: H }; g.add(c); pieces.push(c); colliders.push(c); }
    const tri = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, 2.4)]);
    add(new THREE.ExtrudeGeometry(tri, { depth: 1.6, bevelEnabled: false }), outer, 0, roofY + 0.2, hd - 0.4);
    add(new THREE.BoxGeometry(W + 0.4, 0.35, 2.2), accentMat, 0, roofY + 0.05, hd + 0.4);
  } else if (A.roof === 'awnings') {
    const stripes = canvasTex(256, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f1e9' : accent; x.fillRect(i * 32, 0, 32, h); } });
    const aw = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, 0.12, 1.6), [grey, grey, new THREE.MeshStandardMaterial({ map: stripes }), grey, grey, grey]);
    aw.position.set(0, -0.35, hd + 0.75); aw.rotation.x = 0.25; aw.castShadow = true; upper.add(aw);
    for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), new THREE.MeshStandardMaterial({ color: ['#e8473f', '#f2c06b', '#3fb6e8', '#35b46b'][i % 4] })); f.position.set(-hw + 0.8 + i * 1.15, roofY + 1.1 - Math.sin(i / 11 * Math.PI) * 0.4, hd - 0.6); f.rotation.x = Math.PI; upper.add(f); }
  } else if (A.roof === 'sawtooth') {
    const tooth = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3, 0), new THREE.Vector2(0, 2)]);
    for (let i = 0; i < 4; i++) { const t = add(new THREE.ExtrudeGeometry(tooth, { depth: W - 1, bevelEnabled: false }), outer, hw - 0.5, roofY + 0.2, -hd + 0.6 + i * 3.2); t.rotation.y = -Math.PI / 2; }
    const win = canvasPlane(128, 128, (x, w) => { x.fillStyle = frameCol; x.beginPath(); x.arc(w / 2, w / 2, 62, 0, 7); x.fill(); x.fillStyle = '#9fd3ea'; x.beginPath(); x.arc(w / 2, w / 2, 52, 0, 7); x.fill(); x.strokeStyle = frameCol; x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, 10); x.lineTo(w / 2, w - 10); x.moveTo(10, w / 2); x.lineTo(w - 10, w / 2); x.stroke(); }, 2.6, 2.6);
    win.position.set(-3.5, fh * Math.min(1.5, floors - 0.5), hd + 0.13); upper.add(win);
  } else if (A.roof === 'gable') {
    // pitched roof over the whole house, with a chimney
    const rise = 3, half = hd + 0.6, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    const tiles = new THREE.MeshStandardMaterial({ color: new THREE.Color(accent).lerp(new THREE.Color('#7a3b2e'), 0.55), roughness: 0.85 });
    for (const sd of [-1, 1]) { const r = add(new THREE.BoxGeometry(W + 1, 0.22, slope), tiles, 0, roofY + rise / 2 + 0.2, sd * half / 2); r.rotation.x = sd * ang; }
    const tri = new THREE.Shape([new THREE.Vector2(-hd, 0), new THREE.Vector2(hd, 0), new THREE.Vector2(0, rise)]);
    for (const sd of [-1, 1]) { const gm = add(new THREE.ShapeGeometry(tri), outer, sd * (hw - 0.05), roofY + 0.2, 0); gm.rotation.y = Math.PI / 2; gm.material = outer; }
    add(new THREE.BoxGeometry(0.9, 2.2, 0.9), new THREE.MeshStandardMaterial({ color: '#8d6e63' }), hw * 0.5, roofY + rise * 0.8, -hd * 0.3);
  } else if (A.roof === 'terrace') {
    // roof terrace: deck, parasols and loungers
    add(new THREE.BoxGeometry(W - 1, 0.12, D - 1), new THREE.MeshStandardMaterial({ color: '#b07a44' }), 0, roofY + 0.26, 0);
    const parasol = (x, z, c) => { add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), frame, x, roofY + 1.4, z); add(new THREE.ConeGeometry(1.4, 0.6, 10), new THREE.MeshStandardMaterial({ color: c }), x, roofY + 2.6, z); };
    parasol(-3.5, -2.5, accent); parasol(2.5, -3.5, '#f4f1e9'); parasol(3.5, 1.5, accent);
    if (opts.spawn) for (const [x, z, r] of [[-3.5, -1, 0], [-2, -1, 0], [2.5, -2, 180], [1, 2.5, 90]]) { const o = opts.spawn('f_loungeChair'); o.position.set(x, roofY + 0.32, z); o.rotation.y = r * Math.PI / 180; upper.add(o); }
    for (const sd of [-1, 1]) add(new THREE.BoxGeometry(W - 0.6, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.45 }), 0, roofY + 0.75, sd * (hd - 0.35));
  } else if (A.roof === 'chimneys') {
    for (const [x, z, h] of [[-4.5, -3.5, 4.5], [-2.6, -3.5, 3.6]]) { add(new THREE.CylinderGeometry(0.45, 0.55, h, 12), new THREE.MeshStandardMaterial({ color: '#8d6e63' }), x, roofY + h / 2, z); add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), new THREE.MeshStandardMaterial({ color: '#e8473f' }), x, roofY + h - 0.6, z); }
    for (const x of [2, 4.5]) add(new THREE.BoxGeometry(1.6, 1, 1.6), grey, x, roofY + 0.7, -2);
  }
  // the company name in big letters along the front of the roof (on the pediment for classic)
  const ped = A.roof === 'pediment';
  const name = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, (W - 1) * 0.16), new THREE.MeshBasicMaterial({ map: bigName(opts.name || '', accent), transparent: true, depthWrite: false }));
  name.position.set(0, roofY + (ped ? 3.2 : 1.6), ped ? hd + 1.3 : hd - 1.0); upper.add(name);
  add(new THREE.BoxGeometry(W - 1, 0.1, 0.12), frame, 0, roofY + (ped ? 2.35 : 0.75), ped ? hd + 1.22 : hd - 1.08);

  // pendant lamps hanging over the room
  const shade = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, side: THREE.DoubleSide }), bulb = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd98a', emissiveIntensity: 1 });
  for (const [x, z] of opts.lamps || []) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), frame); cord.position.set(x, H - 0.45, z); g.add(cord);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.4, 14, 1, true), shade); sh.position.set(x, H - 1.05, z); g.add(sh);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bulb); b2.position.set(x, H - 1.2, z); b2.userData.light = { color: '#ffd98a', power: 12, range: 8 }; g.add(b2);
  }

  // cut-away: 0 = closed, 1 = upper floors gone and walls at waist height
  let cut = 0;
  function update(dt, inside) {
    const target = inside ? 1 : 0;
    if (Math.abs(cut - target) < 0.001) return;
    cut += (target - cut) * Math.min(1, dt * 6); if (Math.abs(cut - target) < 0.01) cut = target;
    upper.position.y = H + cut * 30; upper.visible = cut < 0.95; upper.updateMatrix();
    for (const m of pieces) {
      const keep = 1.15;
      if (m.userData.bottom >= keep) m.visible = cut < 0.5;
      else m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (keep - m.userData.bottom) / m.userData.h), cut);
      m.updateMatrix();
    }
  }
  const isInside = local => Math.abs(local.x) < hw - T && Math.abs(local.z) < hd - T;
  return { group: g, colliders, update, isInside, height: H + roofY + 1 };
}
