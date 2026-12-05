// Turns a room exactly as the Vibe Tribe backend stores it (8 × 8 cell grid, prop types,
// left/right walls with wall items, or an uploaded PNG) into 3D on an island plot, using the
// CC0 kit. col → local x, row → local z, rot in degrees about y; cell (0,0) is the back corner.
import * as THREE from 'three';

export const GRID = 8, PLOT = 14, CELL = PLOT / GRID;
const FOOT = { mainframe: [1, 1], desk: [2, 1], 'desk-setup': [2, 2], 'laptop-desk': [2, 1], chair: [1, 1], camera: [1, 1], softbox: [1, 1], 'big-screen': [2, 1], sofa: [2, 1],
  armchair: [1, 1], 'coffee-table': [1, 1], plant: [1, 1], tree: [1, 1], cactus: [1, 1], bookshelf: [2, 1], rug: [3, 2], lamp: [1, 1], 'server-rack': [1, 1], whiteboard: [2, 1],
  easel: [1, 1], rocket: [2, 2], 'dumbbell-rack': [2, 1], 'weight-bench': [2, 1], 'water-cooler': [1, 1], 'yoga-mat': [2, 1], phone: [1, 1], reception: [2, 1], column: [1, 1],
  bust: [1, 1], lectern: [1, 1], clock: [1, 1], stage: [2, 2], bench: [2, 1], 'lamp-post': [1, 1], 'coffee-bar': [2, 1], crates: [1, 1], trophy: [1, 1], mic: [1, 1],
  speaker: [1, 1], arcade: [1, 1], globe: [1, 1], billboard: [2, 1] };
const WALL_SPAN = { poster: 2, frame: 1, window: 2, 'wall-screen': 2, neon: 3, shelf: 2, logo: 3, 'wall-clock': 1 };
// backend prop type -> kit parts: [modelId, dx, dz, rotOffset, y, scale] (offsets in metres, prop-local)
const MAP = {
  desk: [['f_desk', 0, 0]], 'desk-setup': [['f_desk', 0, -0.3], ['f_computerScreen', 0, -0.45, 0, 0.77], ['f_chairDesk', 0, 0.55, 180]],
  'laptop-desk': [['f_desk', 0, 0], ['laptop', 0, 0, 0, 0.77, 1.3]], chair: [['f_chairDesk', 0, 0]], camera: [['tripod', 0, 0, 0, 0, 0.9], ['video_camera', 0, 0, 0, 1.08]],
  softbox: [['lamp_floor', 0, 0]], 'big-screen': [['tv_modern', 0, 0, 0, 0, 1.3]], sofa: [['f_loungeSofa', 0, 0]], armchair: [['f_loungeChair', 0, 0]],
  'coffee-table': [['f_tableCoffee', 0, 0, 0, 0, 0.8]], plant: [['potted_plant', 0, 0]], tree: [['tree_small', 0, 0, 0, 0, 0.75]], cactus: [['plant_small', 0, 0, 0, 0, 2.2]],
  bookshelf: [['bookcase', 0, 0, 0, 0, 1]], rug: [['f_rugRectangle', 0, 0, 0, 0, 1.4]], lamp: [['lamp_floor', 0, 0]], 'server-rack': [['computer_large', 0, 0]],
  whiteboard: [['whiteboard', 0, 0]], easel: [['easel', 0, 0, 0, 0, 0.9]], rocket: [['landing_pad', 0, 0, 0, 0, 2.6], ['rocket', 0, 0, 0, 0.65, 1.3]],
  'dumbbell-rack': [['f_sideTable', 0, 0], ['dumbbell', -0.3, 0, 0, 0.77, 1.3], ['dumbbell', 0.35, 0, 0, 0.77, 1.3]], 'weight-bench': [['bench', 0, 0, 0, 0, 0.8], ['dumbbell', 0, 0, 90, 0.55, 2.6]],
  'water-cooler': [['water_bottle', 0, 0, 0, 0, 3]], 'yoga-mat': [['mat', 0, 0]], phone: [['f_sideTable', 0, 0, 0, 0, 0.6], ['desk_phone', 0, 0, 0, 0.46, 1.6]],
  reception: [['f_kitchenBar', -0.45, 0], ['f_kitchenBar', 0.45, 0], ['computer_screen', 0, -0.05, 0, 0.84, 0.9], ['desk_phone', 0.6, 0.05, 0, 0.84, 1.2]],
  column: [['column', 0, 0, 0, 0, 1.2]], bust: [['column_simple', 0, 0, 0, 0, 0.55]], lectern: [['f_sideTable', 0, 0, 0, 0, 0.8], ['book_set', 0, 0, 0, 0.62]],
  clock: [['stopwatch', 0, 0, 0, 0, 1.6]], stage: [['f_rugRound', 0, 0, 0, 0, 1.6], ['speaker_small', 0, -0.4, 0, 0, 1.6]], bench: [['bench', 0, 0, 0, 0, 0.9]],
  'lamp-post': [['streetlight', 0, 0]], 'coffee-bar': [['f_kitchenBar', -0.45, 0], ['f_kitchenBar', 0.45, 0], ['coffee_machine', 0.2, 0, 0, 0.84]],
  crates: [['f_cardboardBoxClosed', 0, 0, 0, 0, 1.6], ['f_cardboardBoxClosed', 0.1, 0.1, 20, 0.9, 1.2]], trophy: [['prize_wheel', 0, 0, 0, 0, 0.6]], mic: [['speaker_small', 0, 0, 0, 0, 2.5]],
  speaker: [['speaker', 0, 0]], arcade: [['arcade_machine', 0, 0]], globe: [['satellite_dish', 0, 0, 0, 0, 0.5]], billboard: [['whiteboard', 0, 0]],
};
const PNG_KIOSK = { col: 7, row: 5 };

const cellCenter = (col, row, w = 1, d = 1) => [-PLOT / 2 + (col + w / 2) * CELL, -PLOT / 2 + (row + d / 2) * CELL];

// props in the island-room format used by rooms.js, plus where the mainframe stands
export function specLayout(spec) {
  const props = [];
  let mainframe = null;
  if (spec.image) {
    mainframe = cellCenter(PNG_KIOSK.col, PNG_KIOSK.row);
    return { props, mainframe };
  }
  for (const p of spec.props || []) {
    const [w0, d0] = FOOT[p.type] || [1, 1], turned = p.rot === 90 || p.rot === 270;
    const [w, d] = turned ? [d0, w0] : [w0, d0];
    const [cx, cz] = cellCenter(p.col, p.row, w, d);
    if (p.type === 'mainframe') { mainframe = [cx, cz, p.rot || 0]; continue; }
    const a = THREE.MathUtils.degToRad(p.rot || 0), co = Math.cos(a), si = Math.sin(a);
    for (const [id, dx = 0, dz = 0, r = 0, y = 0, s = 1] of MAP[p.type] || [['f_cardboardBoxClosed', 0, 0]])
      props.push([id, cx + dx * co + dz * si, cz - dx * si + dz * co, (p.rot || 0) + r, y, s]);
  }
  return { props, mainframe: mainframe || cellCenter(7, 7) };
}

// ---------------------------------------------------------------- textures drawn in code
const texCache = new Map();
function tex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
const shade = (hex, k) => '#' + new THREE.Color(hex).offsetHSL(0, 0, k).getHexString();
export function floorTex(color, pattern) {
  return tex('f' + color + pattern, 256, 256, (x, w, h) => {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    x.strokeStyle = shade(color, -0.08); x.fillStyle = shade(color, 0.05); x.lineWidth = 2;
    if (pattern === 'planks') for (let i = 0; i < 8; i++) { x.strokeRect(0, i * 32, w, 32); x.beginPath(); x.moveTo((i % 2) * 128 + 64, i * 32); x.lineTo((i % 2) * 128 + 64, i * 32 + 32); x.stroke(); }
    if (pattern === 'tiles' || pattern === 'grid') for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
    if (pattern === 'checker') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32);
    if (pattern === 'carpet') for (let i = 0; i < 900; i++) { x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    if (pattern === 'concrete') for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); x.fill(); }
  });
}
export function wallTex(color, style) {
  return tex('w' + color + style, 256, 128, (x, w, h) => {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    x.strokeStyle = shade(color, -0.1); x.lineWidth = 2;
    if (style === 'brick') for (let r = 0; r < 8; r++) { x.beginPath(); x.moveTo(0, r * 16); x.lineTo(w, r * 16); x.stroke(); for (let c = 0; c < 9; c++) { const xx = c * 32 + (r % 2) * 16; x.beginPath(); x.moveTo(xx, r * 16); x.lineTo(xx, r * 16 + 16); x.stroke(); } }
    if (style === 'panels') for (let c = 0; c < 4; c++) x.strokeRect(c * 64 + 6, 10, 52, h - 20);
    if (style === 'stripes') { x.fillStyle = shade(color, 0.06); for (let c = 0; c < 8; c++) if (c % 2) x.fillRect(c * 32, 0, 32, h); }
    if (style === 'glass') { x.fillStyle = 'rgba(190,230,255,.55)'; for (let c = 0; c < 4; c++) x.fillRect(c * 64 + 4, 4, 56, h - 8); }
  });
}
function wallItemTex(item, accent) {
  const c = item.color || accent, txt = (item.text || '').toUpperCase();
  return tex('i' + item.type + c + txt + item.screen, 256, 128, (x, w, h) => {
    if (item.type === 'neon') { x.fillStyle = '#1a1420'; x.fillRect(0, 0, w, h); x.shadowColor = c; x.shadowBlur = 18; x.fillStyle = c; x.font = '700 54px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt || 'OPEN', w / 2, h / 2, w - 20); }
    else if (item.type === 'logo') { x.clearRect(0, 0, w, h); x.fillStyle = c; x.font = '900 70px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt || '★', w / 2, h / 2, w - 10); }
    else if (item.type === 'poster') { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#10151D'; x.font = '700 30px system-ui'; x.textAlign = 'center'; x.fillText(txt.slice(0, 14), w / 2, 52, w - 16); x.fillRect(30, 76, w - 60, 8); x.fillRect(30, 94, w - 100, 8); }
    else if (item.type === 'frame') { x.fillStyle = '#6d4c41'; x.fillRect(0, 0, w, h); x.fillStyle = shade(c, 0.15); x.fillRect(12, 12, w - 24, h - 24); x.fillStyle = shade(c, -0.15); x.beginPath(); x.moveTo(12, h - 12); x.lineTo(w / 2, 40); x.lineTo(w - 12, h - 12); x.fill(); }
    else if (item.type === 'window') { x.fillStyle = '#f4f1e9'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fd8f0'; x.fillRect(10, 10, w / 2 - 15, h - 20); x.fillRect(w / 2 + 5, 10, w / 2 - 15, h - 20); }
    else if (item.type === 'wall-screen') { x.fillStyle = '#10151D'; x.fillRect(0, 0, w, h); x.strokeStyle = '#72C6BD'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 10; i++) x.lineTo(20 + i * 24, 70 - Math.sin(i) * 30); x.stroke(); }
    else if (item.type === 'shelf') { x.clearRect(0, 0, w, h); x.fillStyle = '#7a5230'; x.fillRect(0, h - 22, w, 14); ['#e8473f', '#4f8fe6', '#f2c06b', '#35b46b'].forEach((k, i) => { x.fillStyle = k; x.fillRect(20 + i * 55, h - 70 + (i % 2) * 14, 30, 48 - (i % 2) * 14); }); }
    else if (item.type === 'wall-clock') { x.clearRect(0, 0, w, h); x.fillStyle = '#f4f1e9'; x.beginPath(); x.arc(w / 2, h / 2, 56, 0, 7); x.fill(); x.strokeStyle = '#10151D'; x.lineWidth = 6; x.stroke(); x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2, h / 2 - 40); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + 28, h / 2); x.stroke(); }
  });
}

// floor, walls and wall items; returns objects that should block walking
// walls: false when a building already surrounds the room (its inside faces use the room's wall style)
export function buildSpecDecor(spec, parent, accent, { walls = true } = {}) {
  const blockers = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(PLOT, PLOT).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorTex(spec.floor?.color || '#4A5263', spec.floor?.pattern || 'plain') }));
  floor.position.y = 0.01; floor.receiveShadow = true; parent.add(floor);
  const H = 3.2, T = 0.32, wcol = spec.walls?.color || '#556079', wtex = wallTex(wcol, spec.walls?.style || 'plain');
  const mat = new THREE.MeshStandardMaterial({ map: wtex });
  if (walls && spec.walls?.left) { const m = new THREE.Mesh(new THREE.BoxGeometry(T, H, PLOT), mat); m.position.set(-PLOT / 2 + T / 2, H / 2, 0); m.castShadow = m.receiveShadow = true; parent.add(m); blockers.push(m); }
  if (walls && spec.walls?.right) { const m = new THREE.Mesh(new THREE.BoxGeometry(PLOT, H, T), mat); m.position.set(0, H / 2, -PLOT / 2 + T / 2); m.castShadow = m.receiveShadow = true; parent.add(m); blockers.push(m); }
  const pulses = [];
  for (const item of spec.image ? [] : spec.wall || []) {
    const span = (WALL_SPAN[item.type] || 1) * CELL, along = -PLOT / 2 + ((item.at || 0) + (WALL_SPAN[item.type] || 1) / 2) * CELL;
    const tall = ['frame', 'wall-clock'].includes(item.type) ? span * 0.9 : span * 0.5;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.92, tall), new THREE.MeshBasicMaterial({ map: wallItemTex(item, accent), transparent: ['logo', 'shelf', 'wall-clock'].includes(item.type) || !!item.pulse }));
    const y = item.type === 'window' || item.type === 'poster' || item.type === 'frame' ? 1.8 : 2.2;
    if (item.side === 'left') { m.position.set(-PLOT / 2 + T + 0.02, y, along); m.rotation.y = Math.PI / 2; }
    else { m.position.set(along, y, -PLOT / 2 + T + 0.02); }
    parent.add(m);
    if (item.type === 'neon' && item.pulse) pulses.push(m.material);
  }
  return { blockers, pulses };
}
