// Fills the free floor of an HQ according to its theme (js/themes.js): units along the solid
// walls, themed furniture clusters in the middle, plants in the corners, and pendant lamps.
// Never touches what the member placed, and keeps a clear path from the door to the mainframe.
import { THEMES } from './themes.js';

const GRID = 8, PLOT = 14, CELL = PLOT / GRID;
const toCell = v => Math.floor((v + PLOT / 2) / CELL);
const at = (c, r, w = 1, d = 1) => [-PLOT / 2 + (c + w / 2) * CELL, -PLOT / 2 + (r + d / 2) * CELL];

// props: [[id, x, z, rot, y, scale]]; returns { props: extra props, seats: [[x, z, rotDeg]], lamps: [[x, z]] }
export function furnish(props, byId, { mainframe, owner, seed = 1, theme = 'office' }) {
  const T = THEMES[theme] || THEMES.office;
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const busy = Array.from({ length: GRID }, () => Array(GRID).fill(false));
  const mark = (c, r) => { if (c >= 0 && c < GRID && r >= 0 && r < GRID) busy[r][c] = true; };
  for (const [id, x, z, rot = 0, y = 0, sc = 1] of props) {
    if (y > 0.3 || !byId[id]) continue;
    let [w, , d] = byId[id].size_m; w *= sc; d *= sc;
    if (Math.abs(Math.round(rot / 90)) % 2) [w, d] = [d, w];
    for (let c = toCell(x - w / 2 + 0.05); c <= toCell(x + w / 2 - 0.05); c++) for (let r = toCell(z - d / 2 + 0.05); r <= toCell(z + d / 2 - 0.05); r++) mark(c, r);
  }
  // keep clear: doorway corridor, mainframe, owner, and the walk between door and mainframe
  for (let r = 4; r < GRID; r++) { mark(3, r); mark(4, r); }
  const mc = toCell(mainframe[0]), mr = toCell(mainframe[1]);
  for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) mark(mc + dc, mr + dr);
  mark(toCell(owner[0]), toCell(owner[1]));
  for (let t = 0; t <= 1; t += 0.05) mark(Math.round(3.5 + (mc - 3.5) * t), Math.round(7 + (mr - 7) * t));
  const free = (c, r) => c >= 0 && c < GRID && r >= 0 && r < GRID && !busy[r][c];
  const freeBlock = (c, r, w, d) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (!free(c + i, r + j)) return false; return true; };
  const takeBlock = (c, r, w, d) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) mark(c + i, r + j); };

  const out = [], seats = [];
  const put = (id, x, z, rot = 0, y = 0, sc = 1) => out.push([id, x, z, rot, y, sc]);
  const scaleOf = id => id === 'water_bottle' ? 3 : id === 'vending_machine' ? 0.85 : id === 'computer_large' ? 0.9 : 1;
  // 1. wall units: back wall (row 0, facing +z) and left wall (col 0, facing +x)
  let n = Math.floor(rnd() * T.wall.length);
  for (let c = 1; c < GRID - 1; c++) if (free(c, 0) && rnd() < 0.85) { const id = T.wall[n++ % T.wall.length], [x, z] = at(c, 0); put(id, x, z - 0.35, 0, 0, scaleOf(id)); mark(c, 0); }
  for (let r = 1; r < GRID - 1; r++) if (free(0, r) && rnd() < 0.75) { const id = T.wall[n++ % T.wall.length], [x, z] = at(0, r); put(id, x - 0.35, z, 90, 0, scaleOf(id)); mark(0, r); }
  // 2. themed clusters across the floor, biggest first, cycling through the theme's set
  const order = [...T.clusters].sort((a, b) => b.w * b.d - a.w * a.d);
  let placed = 0, k = Math.floor(rnd() * order.length);
  for (let pass = 0; pass < 3; pass++) for (let r = 1; r <= GRID - 2; r++) for (let c = 1; c <= GRID - 2; c++) {
    if (placed >= 7) break;
    const cl = order[k % order.length];
    if (!freeBlock(c, r, cl.w, cl.d) || rnd() < 0.3) continue;
    const [cx, cz] = at(c, r, cl.w, cl.d);
    for (const [id, dx = 0, dz = 0, rot = 0, y = 0, sc = 1] of cl.parts) put(id, cx + dx, cz + dz, rot, y, sc);
    if (cl.seat) seats.push([cx + cl.seat[0], cz + cl.seat[1], cl.seat[2]]);
    takeBlock(c, r, cl.w, cl.d); placed++; k++;
  }
  // 3. plants in the corners and along the glass
  for (const [c, r] of [[0, 0], [7, 0], [0, 7], [7, 7], [7, 3], [7, 5]]) if (free(c, r) && rnd() < 0.8) {
    const [x, z] = at(c, r), id = T.plants[Math.floor(rnd() * T.plants.length)]; put(id, x, z, rnd() * 360, 0, id === 'tree_small' ? 0.7 : 1); mark(c, r);
  }
  // 4. pendant lamps over the middle of the room
  const lamps = [[2, 2], [5, 2], [2, 5], [5, 5]].map(([c, r]) => at(c, r));
  return { props: out, seats, lamps };
}

// themed posters / neon for the solid walls when the member left them bare
export function wallDecor(existing, accent, seed = 1, theme = 'office') {
  const T = THEMES[theme] || THEMES.office;
  const used = { left: new Set(), right: new Set() };
  const spans = { poster: 2, frame: 1, window: 2, 'wall-screen': 2, neon: 3, shelf: 2, logo: 3, 'wall-clock': 1 };
  for (const w of existing || []) for (let k = 0; k < (spans[w.type] || 1); k++) used[w.side]?.add((w.at || 0) + k);
  const pool = [
    { type: 'neon', text: T.neon, pulse: true, color: accent },
    { type: 'poster', text: T.posters[0], color: accent }, { type: 'frame' }, { type: 'wall-clock' },
    { type: 'poster', text: T.posters[1] }, { type: 'shelf' }, { type: 'wall-screen', screen: 'chart' }, { type: 'poster', text: T.posters[2], color: accent },
  ];
  const out = []; let i = seed % 3;
  for (const side of ['right', 'left']) for (let a = 0; a < GRID; a++) {
    const item = pool[i % pool.length], span = spans[item.type];
    if (a + span > GRID || [...Array(span).keys()].some(k => used[side].has(a + k))) continue;
    if ((a + seed) % 4 === 3) continue;
    out.push({ ...item, side, at: a });
    for (let k = 0; k < span; k++) used[side].add(a + k);
    a += span; i++;
  }
  return out;
}
