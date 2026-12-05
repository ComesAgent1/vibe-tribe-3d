// The square world grid from the brief: a 2×2 Tribe Center plaza, and every approved room
// takes one cell that shares an edge with the plaza or with another approved room.
import * as THREE from 'three';

export const PITCH = 34;          // island spacing: 23 m island + an 11 m bridge
export const PLOT = 14;
export const PLAZA_CELLS = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const PLAZA_CENTER = new THREE.Vector3(PITCH, 0, PITCH);
export const key = c => c[0] + ',' + c[1];
export const unkey = k => k.split(',').map(Number);
export const cellCenter = ([i, j]) => new THREE.Vector3(i * PITCH + PITCH / 2, 0, j * PITCH + PITCH / 2);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Local frame of a cell: +z points along the bridge towards the island it grew from
// (or towards the plaza when no direction is given).
export function frame(cell, forcedDir) {
  const c = cellCenter(cell), d = PLAZA_CENTER.clone().sub(c);
  const dir = forcedDir ? forcedDir.clone() : Math.abs(d.x) > Math.abs(d.z) ? new THREE.Vector3(Math.sign(d.x), 0, 0) : new THREE.Vector3(0, 0, Math.sign(d.z) || 1);
  const yaw = Math.atan2(dir.x, dir.z), co = Math.cos(yaw), si = Math.sin(yaw);
  return { cell, c, dir, yaw, at: (x, z, y = 0) => new THREE.Vector3(c.x + x * co + z * si, y, c.z - x * si + z * co) };
}

// Open edges: free cells next to the plaza or to an approved room.
export function openCells(approved, reserved = new Set()) {
  const grown = new Set([...PLAZA_CELLS.map(key), ...approved]);
  const out = new Map();
  for (const k of grown) {
    const [i, j] = unkey(k);
    for (const [di, dj] of N4) {
      const n = key([i + di, j + dj]);
      if (!grown.has(n) && !reserved.has(n)) out.set(n, [i + di, j + dj]);
    }
  }
  return [...out.values()];
}

// Which grown neighbour a cell hangs off: the one closest to the plaza. Returns a unit direction.
export function parentDir(cell, grown) {
  const best = N4.map(([di, dj]) => [cell[0] + di, cell[1] + dj]).filter(n => grown.has(key(n)))
    .sort((a, b) => cellCenter(a).distanceTo(PLAZA_CENTER) - cellCenter(b).distanceTo(PLAZA_CENTER))[0];
  return best ? new THREE.Vector3(best[0] - cell[0], 0, best[1] - cell[1]) : null;
}
export const isPlaza = c => PLAZA_CELLS.some(p => p[0] === c[0] && p[1] === c[1]);

// The next room goes to the open edge closest to the plaza (ties broken clockwise).
export function nextCell(approved, reserved) {
  const cells = openCells(approved, reserved);
  const score = c => { const p = cellCenter(c); return p.distanceTo(PLAZA_CENTER) + Math.atan2(p.z - PLAZA_CENTER.z, p.x - PLAZA_CENTER.x) * 0.01; };
  return cells.sort((a, b) => score(a) - score(b))[0];
}
