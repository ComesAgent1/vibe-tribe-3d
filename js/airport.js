// Tribe International: a small airport on its own island out in the river. Two planes land, taxi
// to their gate, wait, taxi out and take off again, on a loop. You can watch them (not board) and
// walk into the terminal: check-in desks with a baggage belt, a live departures board, gate seats
// facing the apron, a shop and a café. The control tower's radar turns and the windsock sways.
import * as THREE from 'three';
import { kit } from './places.js';

export const AIRPORT_SIZE = { w: 140, d: 50 };
const DESTS = ['Pixel Harbor', 'Commit City', 'Neon Bay', 'Arcade Isle', 'Merge Point', 'Deploy Falls', 'Cache Coast', 'Prompt Springs', 'Lambda Lake', 'Vibe Valley'];

function canvasTex(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return Object.assign(t, { cv }); }

// a small jet built from boxes and cylinders; forward is +z
function makePlane(livery) {
  const g = new THREE.Group();
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const white = M('#f4f6f8'), paint = M(livery.color), dark = M('#26303b'), metal = M('#9aa4ae', { metalness: 0.6, roughness: 0.3 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(1.1, 1.1, 12, 18).rotateX(Math.PI / 2), white, 0, 2.0, 0);
  add(new THREE.SphereGeometry(1.1, 18, 12), white, 0, 2.0, 6).scale.set(1, 1, 1.7);
  add(new THREE.ConeGeometry(1.1, 4.2, 18).rotateX(-Math.PI / 2), white, 0, 2.2, -8.1);
  add(new THREE.BoxGeometry(2.26, 0.34, 12.4), paint, 0, 1.75, -0.2);                       // cheat line along both sides
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.28, 0.42), dark, s * 1.1, 2.35, -4.4 + i * 1.15);
  add(new THREE.BoxGeometry(1.4, 0.4, 0.9), dark, 0, 2.75, 6.6).rotation.x = -0.35;          // cockpit windows
  const wing = add(new THREE.BoxGeometry(16, 0.26, 2.8), white, 0, 1.5, 0.4); wing.rotation.y = 0;
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.55, 0.5, 2.4, 14).rotateX(Math.PI / 2), metal, s * 3.6, 0.95, 1.4);
    add(new THREE.BoxGeometry(0.16, 0.8, 0.4), white, s * 3.6, 1.25, 0.9);
    add(new THREE.BoxGeometry(5.6, 0.2, 1.5), white, s * 2.9, 2.35, -8.2);
  }
  add(new THREE.BoxGeometry(0.28, 3.3, 2.6), paint, 0, 3.8, -8.4).rotation.x = -0.35;      // tail fin in the livery colour
  // landing gear
  for (const [x, z] of [[0, 5], [-1.6, -0.6], [1.6, -0.6]]) { add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), metal, x, 0.8, z); add(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 12).rotateZ(Math.PI / 2), dark, x, 0.36, z); }
  // navigation lights (red left, green right) and a beacon that blinks
  const red = new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), green = new THREE.MeshBasicMaterial({ color: '#3bff7a' }), beacon = new THREE.MeshBasicMaterial({ color: '#ff5a5a' });
  add(new THREE.SphereGeometry(0.16, 8, 6), red, -8, 1.5, 0.4); add(new THREE.SphereGeometry(0.16, 8, 6), green, 8, 1.5, 0.4);
  const bcn = add(new THREE.SphereGeometry(0.18, 8, 6), beacon, 0, 3.15, -1);
  // livery name on the tail
  const t = canvasTex(256, 128), x = t.cv.getContext('2d'); x.fillStyle = livery.color; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ffffff'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.fillText(livery.short, 128, 78);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: t })); p.position.set(s * 0.15, 4.1, -8.4); p.rotation.y = s * Math.PI / 2; g.add(p); }
  g.userData = { bcn, livery };
  g.scale.setScalar(0.62);   // regional jets: ~10 m wingspan, so two pass safely on the runway and the taxiway
  return g;
}

export function buildAirport(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, model, npc, spot } = K, tag = ctx.tag;
  const { w: IW, d: ID } = AIRPORT_SIZE;
  const asphalt = M('#3b4048', { roughness: 1 }), apronM = M('#59606a', { roughness: 1 }), white = M('#f4f6f8'), steel = M('#2f3640', { metalness: 0.4, roughness: 0.5 });
  const RZ = -15, TZ = -4;   // runway and taxiway lines (local z); the terminal faces +z, toward the plaza
  // ---- runway with markings, taxiway, apron
  const rwTex = canvasTex(1024, 64), rx = rwTex.cv.getContext('2d');
  rx.fillStyle = '#3b4048'; rx.fillRect(0, 0, 1024, 64); rx.fillStyle = '#f4f6f8';
  for (let i = 60; i < 964; i += 40) rx.fillRect(i, 30, 22, 4);
  for (const x0 of [10, 990]) for (let j = 0; j < 6; j++) rx.fillRect(x0, 6 + j * 9, 24, 5);
  rx.font = '700 22px system-ui'; rx.save(); rx.translate(56, 32); rx.rotate(Math.PI / 2); rx.textAlign = 'center'; rx.fillText('09', 0, 8); rx.restore();
  rx.save(); rx.translate(968, 32); rx.rotate(-Math.PI / 2); rx.textAlign = 'center'; rx.fillText('27', 0, 8); rx.restore();
  box(124, 0.06, 9, new THREE.MeshStandardMaterial({ map: rwTex, roughness: 1 }), 0, 0.03, RZ);
  box(104, 0.055, 5, asphalt, 0, 0.028, TZ);
  for (const x of [-52, 52]) box(5, 0.055, 10, asphalt, x, 0.028, (RZ + TZ) / 2);
  box(46, 0.05, 9, apronM, 0, 0.025, 2);
  box(4, 0.06, 3, apronM, -10, 0.03, -1.5); box(4, 0.06, 3, apronM, 10, 0.03, -1.5);
  for (const x of [-10, 10]) box(0.3, 0.07, 6, M('#F2C06B'), x, 0.035, 1.5);                 // lead-in lines to each gate
  const edgeLight = new THREE.MeshBasicMaterial({ color: '#ffe08a' }), blueLight = new THREE.MeshBasicMaterial({ color: '#6fa8ff' });
  for (let x = -60; x <= 60; x += 8) for (const z of [RZ - 4.8, RZ + 4.8]) box(0.25, 0.25, 0.25, edgeLight, x, 0.12, z).castShadow = false;
  for (let x = -50; x <= 50; x += 10) box(0.2, 0.2, 0.2, blueLight, x, 0.1, TZ + 2.8).castShadow = false;
  const label = tag('Tribe International · <small>TRB</small>', 'tag room'); label.position.set(0, 16, 14); root.add(label);

  // ---- control tower with a turning radar, and a windsock
  cyl(1.4, 1.8, 13, M('#e6e9ec'), 38, 6.5, 14, 18); solid(38, 14, 3.6, 3.6, 13);
  cyl(2.8, 2.4, 0.6, steel, 38, 13.3, 14, 18);
  cyl(2.7, 2.7, 2.4, new THREE.MeshStandardMaterial({ color: '#7fd3e6', transparent: true, opacity: 0.55, roughness: 0.05 }), 38, 14.8, 14, 18);
  cyl(3.0, 2.8, 0.5, steel, 38, 16.2, 14, 18);
  const radar = new THREE.Group(); radar.position.set(38, 16.6, 14); root.add(radar);
  cyl(0.12, 0.12, 0.8, steel, 0, 0.4, 0, 8, radar); const dish = box(2.4, 0.7, 0.12, M('#d8dde3'), 0, 1.0, 0, radar); dish.rotation.x = -0.3;
  box(0.12, 6, 0.12, steel, -60, 3, -24); const sock = new THREE.Group(); sock.position.set(-60, 5.8, -24); root.add(sock);
  const sockMesh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 12, 1, true).rotateZ(Math.PI / 2).translate(1.3, 0, 0), new THREE.MeshStandardMaterial({ color: '#ff7a45', side: THREE.DoubleSide })); sock.add(sockMesh);

  // ---- the terminal: glass on both long sides, door facing the dock, a roof that lifts when you are inside
  const TX0 = -24, TX1 = 24, TZ0 = 8, TZ1 = 20, H = 6, T = 0.3;
  const hall = new THREE.Group(); root.add(hall);
  const pieces = [];
  const piece = (w, h, d, mat, x, y0, z, isSolid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat); m.position.set(x, y0, z);
    m.castShadow = !mat.transparent; m.receiveShadow = true; m.userData = { bottom: y0, h }; hall.add(m); pieces.push(m);
    if (isSolid && y0 < 1.2) solid(x, z, w, d, y0 + h);
    return m;
  };
  const wallM = M('#eef1f3'), trim = M('#2b3440'), glass = new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.28, roughness: 0.05 });
  box(TX1 - TX0, 0.07, TZ1 - TZ0, M('#d9dde1', { roughness: 0.6 }), 0, 0.035, (TZ0 + TZ1) / 2);
  piece(T, H, TZ1 - TZ0, wallM, TX0 + T / 2, 0, (TZ0 + TZ1) / 2); piece(T, H, TZ1 - TZ0, wallM, TX1 - T / 2, 0, (TZ0 + TZ1) / 2);
  for (const [z, door] of [[TZ0, false], [TZ1, true]]) {   // airside glass (no door), landside glass with a door in the middle
    for (let x = TX0 + 2; x < TX1 - 1; x += 4) {
      const isDoor = door && Math.abs(x) < 2.1;
      if (!isDoor) { piece(3.9, H - 1.4, 0.1, glass, x, 0.5, z); piece(4, 0.5, 0.3, trim, x, 0, z); }
      if (!(door && Math.abs(x - 2) < 0.1)) { piece(0.25, H, 0.35, trim, x - 2, 0, z, false); solid(x - 2, z, 0.3, 0.35, H); }
    }
    piece(TX1 - TX0, 0.9, 0.35, trim, 0, H - 0.9, z, false);
  }
  const roof = new THREE.Group(); roof.position.y = H; hall.add(roof);
  box(TX1 - TX0 + 3, 0.45, TZ1 - TZ0 + 3, M('#f4f6f8'), 0, 0.22, (TZ0 + TZ1) / 2, roof);
  box(TX1 - TX0 + 3.2, 0.2, 0.3, M('#2f9c95'), 0, 0.5, TZ1 + 1.5, roof);
  const nameTex = canvasTex(1024, 160), nx = nameTex.cv.getContext('2d'); nx.clearRect(0, 0, 1024, 160); nx.fillStyle = '#10151D'; nx.font = '800 96px system-ui'; nx.textAlign = 'center'; nx.fillText('TRIBE INTERNATIONAL', 512, 112);
  const nameSign = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.4), new THREE.MeshBasicMaterial({ map: nameTex, transparent: true })); nameSign.position.set(0, 2.2, TZ1 + 1.6); roof.add(nameSign);
  box(4.4, 0.14, 2.4, trim, 0, H - 0.45, TZ1 + 1.4);   // door canopy
  // check-in: four desks, a baggage belt behind, staff
  for (const [i, x] of [-20.5, -17.5, -14.5, -11.5].entries()) {
    box(2.4, 1.05, 0.9, M('#2f9c95'), x, 0.52, 11.8); solid(x, 11.8, 2.4, 0.9, 1.05);
    box(2.5, 0.06, 1.0, M('#f4f6f8'), x, 1.08, 11.8);
    box(0.5, 0.35, 0.05, new THREE.MeshBasicMaterial({ color: '#72C6BD' }), x + 0.6, 1.3, 11.4);
    if (i % 2 === 0) npc(i === 0 ? 'avatar_female_b' : 'avatar_worker', x, 10.6, 0, ['idle', 'interact-right'], 175, { kind: 'agent', name: i === 0 ? 'Sofia' : 'Bram', role: 'Check-in · Tribe International', color: '#4f8fe6' });
    spot('checkin', x, 13.1, Math.PI, { label: 'Check in at the desk' });
  }
  box(11, 0.5, 0.9, M('#2b2f36'), -16, 0.25, 9.3); solid(-16, 9.3, 11, 0.9, 0.5);
  const bags = []; for (let k = 0; k < 6; k++) { const b = box(0.7, 0.45, 0.45, M(['#e5484d', '#3b82f6', '#F2C06B', '#30a46c'][k % 4]), -21 + k * 2, 0.72, 9.3); bags.push(b); }
  const ciTex = canvasTex(512, 96), cx = ciTex.cv.getContext('2d'); cx.fillStyle = '#10151D'; cx.fillRect(0, 0, 512, 96); cx.fillStyle = '#F2C06B'; cx.font = '700 46px system-ui'; cx.fillText('CHECK-IN  1  2  3  4', 26, 64);
  const ciSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), new THREE.MeshBasicMaterial({ map: ciTex })); ciSign.position.set(-16, 4.2, 9.0); hall.add(ciSign);
  // departures board on a column in the middle, facing the door
  const depTex = canvasTex(768, 512);
  box(0.8, 5, 0.8, trim, 0, 2.5, 14.2); solid(0, 14.2, 0.8, 0.8, 5);
  const dep = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ map: depTex })); dep.position.set(0, 3.2, 14.65); hall.add(dep);
  box(6.3, 4.3, 0.15, trim, 0, 3.2, 14.55);
  // gate seats facing the apron windows, a shop and a café
  for (const z of [10.4, 12.6]) for (const x of [11, 16, 21]) { model('bench', x, z, 180, 1); solid(x, z, 2.2, 0.8, 0.6); spot('watch', x, z, Math.PI, { label: 'Watch the planes', returnTo: true, radius: 1.8 }); }
  const gateTex = canvasTex(256, 96), gx = gateTex.cv.getContext('2d'); gx.fillStyle = '#F2C06B'; gx.fillRect(0, 0, 256, 96); gx.fillStyle = '#10151D'; gx.font = '900 56px system-ui'; gx.fillText('GATES 1-2', 14, 68);
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.9), new THREE.MeshBasicMaterial({ map: gateTex })); gateSign.position.set(16, 4.4, 8.4); gateSign.rotation.y = Math.PI; hall.add(gateSign);
  box(4.5, 1.1, 1, M('#8a5a36'), 20.6, 0.55, 18.6); solid(20.6, 18.6, 4.5, 1, 1.1);
  box(4.6, 0.08, 1.1, M('#d9a04a'), 20.6, 1.12, 18.6);
  npc('avatar_male_c', 20.6, 19.5, Math.PI, ['idle', 'interact-left'], 30, { kind: 'barista', name: 'Tomás', role: 'Café · Tribe International', color: '#d9a04a' });
  spot('eat', 20.6, 17.4, 0, { label: 'Buy a sandwich at the café' });
  for (const z of [16.4, 18.6]) { box(0.6, 2.1, 3, M('#c9d1d9'), 8.8, 1.05, z); solid(8.8, z, 0.6, 3, 2.1); for (let k = 0; k < 4; k++) box(0.5, 0.25, 0.5, M(['#ff7cc0', '#72C6BD', '#F2C06B', '#8a6cf0'][k]), 8.8, 0.45 + k * 0.5, z - 0.9 + (k % 2) * 1.2); }
  spot('shop', 10.2, 17.5, -Math.PI / 2, { label: 'Browse the airport shop' });
  for (const [x, z] of [[-23, 19], [23, 19], [-5, 19], [5, 19]]) model('potted_plant', x, z, 0, 1.4);
  // outside: trees and lamps on the landside, a path to the dock
  box(5, 0.07, 6, M('#c9c2b0'), 0, 0.035, 23);
  for (const x of [-40, -32, 26, 50, 58]) { model('tree_small', x, 20, 0, 1.1); solid(x, 20, 0.6, 0.6, 3); }
  for (const x of [-8, 8]) model('lamp_floor', x, 22.5, 0, 1.2);

  // ---- the planes: a loop of approach, landing, taxi to the gate, boarding, taxi out, take-off
  // the second plane runs half a loop behind: runway use (landing ~9-24 s, take-off ~40-52 s) never overlaps
  const planes = [{ short: 'VIBE AIR', color: '#2f9c95' }, { short: 'TRIBE EXP', color: '#d9a440' }].map((liv, i) => {
    const p = makePlane(liv); ctx.scene.add(p); p.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { p, gate: i ? 10 : -10, t: i * 54, flight: 0 };
  });
  const L0 = ctx.L;
  // keyframes in local space: [x, y, z]. The plaza is at local (0, 185). A plane lands heading +x,
  // boards at its gate, takes off heading +x out over open water, then flies a wide circuit around
  // the whole world at 90 m (a circle round the plaza) and comes back to land. It is always on the
  // loop, so most of the time it is in the air.
  const CIRCUIT = (() => {
    const c = [0, 185], a0 = Math.atan2(-15 - c[1], 260 - c[0]), a1 = Math.atan2(-15 - c[1], -260 - c[0]) + Math.PI * 2, r = Math.hypot(260, 200);
    return [1, 2, 3, 4, 5].map(k => { const a = a0 + (a1 - a0) * k / 6; return [c[0] + Math.cos(a) * r, 90, c[1] + Math.sin(a) * r]; });
  })();
  const route = gate => [
    { at: 0, pos: [-260, 80, RZ] }, { at: 9, pos: [-110, 22, RZ] }, { at: 13, pos: [-50, 0.05, RZ] },          // final approach, touchdown
    { at: 18, pos: [24, 0.05, RZ] }, { at: 21, pos: [52, 0.05, RZ] }, { at: 23.5, pos: [52, 0.05, TZ] },        // roll out, off onto the taxiway
    { at: 27.5, pos: [gate, 0.05, TZ] }, { at: 29.5, pos: [gate, 0.05, 1.5] }, { at: 34.5, pos: [gate, 0.05, 1.5] }, // along it, into the gate, boarding
    { at: 36.5, pos: [gate, 0.05, TZ] }, { at: 40.5, pos: [-52, 0.05, TZ] }, { at: 42.5, pos: [-52, 0.05, RZ] }, // push back, taxi to the far end
    { at: 43.5, pos: [-58, 0.05, RZ] }, { at: 49, pos: [0, 0.05, RZ] }, { at: 52, pos: [45, 12, RZ] },          // line up, take-off roll, lift off
    { at: 56, pos: [110, 40, RZ] }, { at: 63, pos: [260, 80, RZ] },                                               // climb out over the water
    ...CIRCUIT.map((pos, k) => ({ at: 63 + 7.5 * (k + 1), pos })), { at: 108, pos: [-260, 80, RZ] },              // the circuit, back to the start
  ];
  const LOOP = 108;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function planeAt(pl, t) {
    const r = route(pl.gate), u = ((t % LOOP) + LOOP) % LOOP;
    if (u >= r.at(-1).at) return null;   // out of sight between flights
    let k = 0; while (k < r.length - 2 && u > r[k + 1].at) k++;
    const a = r[k], b = r[k + 1], f = THREE.MathUtils.clamp((u - a.at) / (b.at - a.at), 0, 1);
    const e = f * f * (3 - 2 * f);
    return { pos: tmp.set(...a.pos).lerp(tmp2.set(...b.pos), b.pos[1] === a.pos[1] ? e : f).clone(), dir: new THREE.Vector3(...b.pos).sub(new THREE.Vector3(...a.pos)), seg: k };
  }
  let depT = 0;
  const flights = Array.from({ length: 6 }, (_, i) => ({ code: `${i % 2 ? 'TX' : 'VT'}${210 + i * 7}`, dest: DESTS[i % DESTS.length], time: `${String(9 + i).padStart(2, '0')}:${i % 2 ? '45' : '15'}` }));
  function drawDepartures(t) {
    const x = depTex.cv.getContext('2d'), w = 768, h = 512;
    x.fillStyle = '#0c1420'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#F2C06B'; x.font = '700 40px ui-monospace, monospace'; x.fillText('DEPARTURES', 28, 56);
    x.fillStyle = '#7f8a96'; x.font = '24px ui-monospace, monospace'; x.fillText('TIME  FLIGHT  DESTINATION      STATUS', 28, 100);
    flights.forEach((f, i) => {
      const status = planes.some(p => p.flight === i && boarding(p)) ? 'BOARDING' : i < 1 ? 'DEPARTED' : (i + Math.floor(t / 20)) % 3 === 0 ? 'DELAYED' : 'ON TIME';
      x.fillStyle = status === 'BOARDING' ? '#72C6BD' : status === 'DELAYED' ? '#ff7a45' : '#f4f1e9';
      x.font = '26px ui-monospace, monospace';
      x.fillText(`${f.time}  ${f.code.padEnd(6)}  ${f.dest.padEnd(15)}  ${status}`, 28, 150 + i * 56);
    });
    depTex.needsUpdate = true;
  }
  const boarding = pl => { const u = ((pl.t % LOOP) + LOOP) % LOOP; return u > 29.5 && u < 34.5; };
  drawDepartures(0);

  K.freeze([radar, sock, roof, ...bags]);
  let cut = 0;
  // the planes fly whether or not the island is on screen
  function tick(dt, t, playerPos, sfx) {
    for (const pl of planes) {
      const before = ((pl.t % LOOP) + LOOP) % LOOP; pl.t += dt; const after = ((pl.t % LOOP) + LOOP) % LOOP;
      if (after < before) { pl.flight = (pl.flight + 1) % flights.length; }
      const s = planeAt(pl, pl.t);
      if (!s) { pl.p.visible = false; continue; }
      pl.p.visible = true;
      const wpos = root.localToWorld(s.pos.clone().setY(0)); wpos.y = L0 + s.pos.y;
      pl.p.position.copy(wpos);
      const dirW = s.dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y);
      const backing = s.seg === 8;   // pushback: nose stays toward the terminal
      const head = Math.atan2(dirW.x, dirW.z) + (backing ? Math.PI : 0);
      if (dirW.lengthSq() > 0.01) { let dh = head - pl.p.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); pl.p.rotation.y += dh * Math.min(1, dt * 3); }
      const climb = Math.atan2(s.dir.y, Math.hypot(s.dir.x, s.dir.z)); pl.p.rotation.x = THREE.MathUtils.lerp(pl.p.rotation.x, -climb, Math.min(1, dt * 2));
      pl.p.userData.bcn.visible = Math.sin(t * 6) > 0.2;
      if (s.seg === 12 && sfx && playerPos.distanceTo(pl.p.position) < 140 && !pl.roared) { pl.roared = true; sfx.whoosh?.(); }
      if (s.seg !== 12) pl.roared = false;
    }
  }
  function update(dt, t, playerPos) {
    const local = root.worldToLocal(playerPos.clone());
    radar.rotation.y = t * 1.4; sock.rotation.y = Math.sin(t * 0.4) * 0.5; sockMesh.rotation.x = Math.sin(t * 2.3) * 0.15;
    bags.forEach((b, k) => { b.position.x = -21 + ((k * 2 + t * 0.8) % 11.5); b.updateMatrix(); });
    depT += dt; if (depT > 3) { depT = 0; drawDepartures(t); }
    if (Math.abs(local.x) > 90 || Math.abs(local.z) > 60) return;
    K.updatePeople(dt);
    const inside = local.x > TX0 && local.x < TX1 && local.z > TZ0 && local.z < TZ1;
    const target = inside ? 1 : 0;
    if (Math.abs(cut - target) > 0.001) {
      cut += (target - cut) * Math.min(1, dt * 6); if (Math.abs(cut - target) < 0.01) cut = target;
      roof.position.y = H + cut * 30; roof.visible = cut < 0.95; roof.updateMatrix();
      for (const m of pieces) { if (m.userData.bottom >= 1.2) m.visible = cut < 0.5; else m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (1.2 - m.userData.bottom) / m.userData.h), cut); m.updateMatrix(); }
    }
  }
  tick(0, 0, new THREE.Vector3(), null);
  return { root, update, tick, spots: K.spots, planes: planes.map(p => p.p), dock: K.toWorld(0, ID / 2 - 1.5), entrance: K.toWorld(0, TZ1 + 2) };
}
