// Vibe Land: an amusement park on its own island in the river. A Ferris wheel whose gondolas stay
// level, a carousel of bobbing horses, a roller coaster with a three-car train, a drop tower, food
// stalls, a ring-toss stand and a lit entrance arch. Every ride can be ridden: E at its gate seats
// you, the ride carries you (seat() gives your seat's world position and heading every frame) and
// lets you off at its exit when the ride ends.
import * as THREE from 'three';
import { kit } from './places.js';

export const PARK_SIZE = { w: 130, d: 84 };

export function buildPark(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, model, npc, spot } = K, tag = ctx.tag;
  const { w: IW, d: ID } = PARK_SIZE;
  const bulbs = new Map();   // parent -> [[x, y, z], ...]: lights that chase, drawn as instanced meshes
  const bulbGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const COLS = ['#ff4fa3', '#F2C06B', '#4ff0ff', '#5fe08a', '#8a6cf0'], COLV = COLS.map(c => new THREE.Color(c));
  const bulb = (parent, x, y, z) => { if (!bulbs.has(parent)) bulbs.set(parent, []); bulbs.get(parent).push([x, y, z]); };
  const white = M('#f4f1e9'), red = M('#e5484d'), steel = M('#3a424d', { metalness: 0.5, roughness: 0.4 }), gold = M('#F2C06B', { metalness: 0.4, roughness: 0.35 });

  // ---- ground: paths and lawns
  box(IW - 10, 0.06, 8, M('#e6d4b0', { roughness: 1 }), 0, 0.03, 26);
  box(8, 0.06, ID - 20, M('#e6d4b0', { roughness: 1 }), 0, 0.03, 0);
  box(IW - 20, 0.06, 7, M('#e6d4b0', { roughness: 1 }), 0, 0.031, -6);
  const label = tag('Vibe Land', 'tag room'); label.position.set(0, 26, 0); root.add(label);

  // ---- entrance arch with chasing bulbs
  for (const x of [-7, 7]) { cyl(0.6, 0.8, 8, M('#8a6cf0'), x, 4, 34, 14); solid(x, 34, 1.6, 1.6, 8); }
  const archSign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#2a1f45'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#F2C06B'; x.font = '900 150px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VIBE LAND', 512, 140); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), side: THREE.DoubleSide }));
  archSign.position.set(0, 8.6, 34); root.add(archSign);
  box(14.4, 0.5, 0.5, gold, 0, 7, 34); box(14.4, 0.5, 0.5, gold, 0, 10.2, 34);
  for (let i = 0; i < 24; i++) bulb(root, -7 + i * 14 / 23, 10.6, 34.3, COLS[i % 5]);

  // ================================================================ rides
  const rides = [];

  // ---- Ferris wheel (in the x-y plane, turning about z)
  const FW = { x: -38, z: -18, y: 17, R: 13.5, n: 12, period: 48 };
  // A-frame legs: from the ground at x ± 7 up to the axle
  for (const s of [-1, 1]) for (const dx of [-7, 7]) { const leg = box(0.5, Math.hypot(7, FW.y), 0.5, steel, FW.x + dx / 2, FW.y / 2, FW.z + s * 2.6); leg.rotation.z = Math.atan2(dx, FW.y); }
  solid(FW.x - 7, FW.z, 1.2, 6.4, 4); solid(FW.x + 7, FW.z, 1.2, 6.4, 4);
  const wheel = new THREE.Group(); wheel.position.set(FW.x, FW.y, FW.z); root.add(wheel);
  cyl(0.8, 0.8, 6, steel, 0, 0, 0, 16, wheel).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(FW.R, 0.22, 8, 64), white); rim.position.z = s * 1.5; wheel.add(rim);
    for (let i = 0; i < FW.n; i++) { const a = i / FW.n * Math.PI * 2, sp = box(0.14, FW.R, 0.14, white, Math.cos(a) * FW.R / 2, Math.sin(a) * FW.R / 2, s * 1.5, wheel); sp.rotation.z = a - Math.PI / 2; } }
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; bulb(wheel, Math.cos(a) * FW.R, Math.sin(a) * FW.R, 1.75, COLS[i % 5]); bulb(wheel, Math.cos(a) * FW.R, Math.sin(a) * FW.R, -1.75, COLS[(i + 2) % 5]); }
  const gondolas = [];
  for (let i = 0; i < FW.n; i++) {
    const g = new THREE.Group(); root.add(g);
    box(2.6, 0.2, 2.2, M(COLS[i % 5]), 0, -2.3, 0, g); box(2.6, 1.0, 0.12, M(COLS[i % 5]), 0, -1.7, 1.05, g); box(2.6, 1.0, 0.12, M(COLS[i % 5]), 0, -1.7, -1.05, g);
    box(2.8, 0.15, 2.4, white, 0, -0.35, 0, g); box(0.1, 0.4, 0.1, steel, 0, -0.1, 0, g);
    gondolas.push(g);
  }
  box(6, 0.5, 4, M('#cdbb98'), FW.x, 0.25, FW.z + 4.6); solid(FW.x, FW.z + 4.6, 6, 4, 0.5);
  const fwAngle = t => t / FW.period * Math.PI * 2;
  const gondolaPos = (i, t) => { const a = i / FW.n * Math.PI * 2 + fwAngle(t) - Math.PI / 2; return new THREE.Vector3(FW.x + Math.cos(a) * FW.R, FW.y + Math.sin(a) * FW.R, FW.z); };
  rides.push({ id: 'wheel', name: 'the Ferris wheel', gate: [FW.x, FW.z + 8], face: Math.PI, exit: [FW.x + 3, FW.z + 8], duration: FW.period,
    board(t) { let best = 0, by = 1e9; for (let i = 0; i < FW.n; i++) { const y = gondolaPos(i, t).y; if (y < by) { by = y; best = i; } } return { i: best }; },
    seat(st, t) { const p = gondolaPos(st.i, t); return { pos: p.add(new THREE.Vector3(0, -2.2, 0)), face: Math.PI }; } });

  // ---- carousel
  const CA = { x: 0, z: -24, r: 5.4, period: 14, n: 10 };
  cyl(8, 8.2, 0.5, M('#f4d6e4'), CA.x, 0.25, CA.z, 40); solid(CA.x, CA.z, 14, 14, 0.5);
  cyl(0.5, 0.5, 6, gold, CA.x, 3.3, CA.z, 14);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(9, 3.2, 20, 1, true), new THREE.MeshStandardMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d'); for (let i = 0; i < 20; i++) { x.fillStyle = i % 2 ? '#ff4fa3' : '#f4f1e9'; x.fillRect(i * 25.6, 0, 25.6, 64); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), side: THREE.DoubleSide }));
  canopy.position.set(CA.x, 7.9, CA.z); root.add(canopy);
  const spinner = new THREE.Group(); spinner.position.set(CA.x, 0.5, CA.z); root.add(spinner);
  const horses = [];
  for (let i = 0; i < CA.n; i++) {
    const a = i / CA.n * Math.PI * 2, h = new THREE.Group(); h.position.set(Math.cos(a) * CA.r, 1.2, Math.sin(a) * CA.r); h.rotation.y = -a; spinner.add(h);
    const col = M(['#f4f1e9', '#a0714f', '#3a3f47', '#f2c06b', '#e48a9a'][i % 5]);
    box(0.08, 5, 0.08, gold, 0, 1.8, 0, h);
    box(0.5, 0.55, 1.5, col, 0, 0.5, 0, h); box(0.4, 0.75, 0.35, col, 0, 0.95, 0.75, h).rotation.x = -0.5; box(0.35, 0.35, 0.6, col, 0, 1.3, 1.0, h);
    for (const [lx, lz] of [[-0.18, 0.55], [0.18, 0.55], [-0.18, -0.55], [0.18, -0.55]]) box(0.12, 0.7, 0.12, col, lx, -0.1, lz, h);
    box(0.55, 0.12, 0.6, M('#e5484d'), 0, 0.82, 0, h);
    horses.push(h);
  }
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; bulb(root, CA.x + Math.cos(a) * 8.8, 6.3, CA.z + Math.sin(a) * 8.8, COLS[i % 5]); }
  rides.push({ id: 'carousel', name: 'the carousel', gate: [CA.x, CA.z + 9.6], face: Math.PI, exit: [CA.x + 3, CA.z + 10], duration: CA.period * 2.5,
    board() { return { i: 0 }; },
    seat(st) { const h = horses[st.i]; h.updateWorldMatrix(true, false); const p = h.localToWorld(new THREE.Vector3(0, 0.55, 0)); const q = new THREE.Quaternion(); h.getWorldQuaternion(q); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return { pos: p, face: e.y }; } });

  // ---- roller coaster: a closed track, supports, a three-car train
  const P = [[16, 2.4, 18], [36, 2.4, 18], [50, 6, 14], [58, 20, 4], [56, 22, -6], [48, 6, -18], [36, 12, -24], [24, 5, -22], [16, 11, -12], [14, 4, 0], [12, 2.4, 10]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const track = new THREE.CatmullRomCurve3(P, true, 'centripetal', 0.5);
  const TL = track.getLength();
  const tubeMat = M('#e5484d', { metalness: 0.3, roughness: 0.4 });
  for (const off of [-0.55, 0.55]) {
    const pts = []; for (let i = 0; i <= 300; i++) { const u = i / 300, p = track.getPointAt(u), tn = track.getTangentAt(u); const side = new THREE.Vector3(-tn.z, 0, tn.x).normalize().multiplyScalar(off); pts.push(p.clone().add(side)); }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, 0.12, 6, true), tubeMat); root.add(rail);
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.08, 0.25), steel, 110);
  for (let i = 0; i < 110; i++) { const u = i / 110, p = track.getPointAt(u), tn = track.getTangentAt(u); ties.setMatrixAt(i, m4.compose(v4.set(p.x, p.y - 0.05, p.z), q4.setFromEuler(e4.set(0, Math.atan2(tn.x, tn.z), 0)), s4.set(1, 1, 1))); }
  root.add(ties);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 1, 6), steel, 44); let np = 0;
  for (let i = 0; i < 44; i++) { const p = track.getPointAt(i / 44); if (p.y > 1.2) { posts.setMatrixAt(np++, m4.compose(v4.set(p.x, p.y / 2, p.z), q4.identity(), s4.set(1, p.y, 1))); solid(p.x, p.z, 0.4, 0.4, p.y); } }
  posts.count = np; posts.castShadow = true; root.add(posts);
  box(10, 0.6, 3.6, M('#cdbb98'), 26, 0.3, 21.6); solid(26, 21.6, 10, 3.6, 0.6);
  const train = [0, 1, 2].map(k => { const c = new THREE.Group(); root.add(c); box(1.6, 0.8, 2.0, M(['#4f8fe6', '#F2C06B', '#5fe08a'][k]), 0, 0.5, 0, c); box(1.6, 0.6, 0.2, M('#2b2f36'), 0, 1.1, -0.9, c); return c; });
  let cu = 0;   // train position along the track (0..1)
  const speedAt = y => Math.max(5, 19 - y * 0.62);
  rides.push({ id: 'coaster', name: 'the roller coaster', gate: [26, 24.6], face: Math.PI, exit: [30, 24.6], duration: 1e9,
    board() { return { dist: 0 }; },
    seat(st) { const c = train[0]; return { pos: c.position.clone().add(new THREE.Vector3(0, 0.75, 0)), face: c.userData.yaw, done: st.dist >= TL }; } });

  // ---- drop tower
  const DT = { x: -30, z: 14, h: 30 };
  cyl(0.9, 1.1, DT.h, steel, DT.x, DT.h / 2, DT.z, 16); solid(DT.x, DT.z, 2.6, 2.6, DT.h);
  cyl(1.3, 1.3, 1.2, red, DT.x, DT.h + 0.6, DT.z, 16);
  const ring = new THREE.Group(); ring.position.set(DT.x, 1.5, DT.z); root.add(ring);
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.35, 8, 24).rotateX(Math.PI / 2), gold));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(0.7, 0.8, 0.5, red, Math.cos(a) * 2.6, 0.3, Math.sin(a) * 2.6, ring).rotation.y = -a; }
  const dropY = t => { const u = (t % 22) / 22; return u < 0.55 ? 1.5 + (DT.h - 4) * (u / 0.55) : u < 0.68 ? DT.h - 2.5 : u < 0.74 ? DT.h - 2.5 - (DT.h - 4) * ((u - 0.68) / 0.06) ** 2 : 1.5; };
  rides.push({ id: 'drop', name: 'the drop tower', gate: [DT.x, DT.z + 5], face: Math.PI, exit: [DT.x + 3, DT.z + 5], duration: 22,
    board() { return {}; },
    seat() { return { pos: new THREE.Vector3(DT.x, ring.position.y + 0.4, DT.z + 2.6), face: 0 }; } });

  // ---- stalls, a ring toss, benches, string lights, people
  const stall = (x, z, col, text) => {
    box(3.6, 1.1, 1.6, M('#f4f1e9'), x, 0.55, z); solid(x, z, 3.6, 1.6, 1.1);
    for (const dx of [-1.7, 1.7]) box(0.12, 2.6, 0.12, steel, x + dx, 1.9, z - 0.7);
    const roof = box(4, 0.25, 2.2, M(col), x, 3.2, z - 0.1); roof.rotation.x = 0.15;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 512, 112); c.fillStyle = '#fff'; c.font = '800 64px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 60); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
    sg.position.set(x, 2.5, z + 0.82); root.add(sg);
  };
  stall(-16, 14, '#ff7cc0', 'COTTON CANDY'); spot('eat', -16, 15.8, Math.PI, { label: 'Buy cotton candy' });
  stall(-8, 14, '#F2C06B', 'LEMONADE'); spot('drink', -8, 15.8, Math.PI, { label: 'Buy a lemonade' });
  stall(12, 30, '#4f8fe6', 'RING TOSS');
  npc('avatar_female_b', -16, 13.0, 0, ['idle', 'interact-right'], 330, { kind: 'vendor', name: 'Candy', role: 'Cotton candy · Vibe Land', color: '#ff7cc0', menu: [['Cotton candy, please', 'eat'], ['A lemonade', 'drink']] });
  npc('avatar_male_a', 4, 22, Math.PI, ['idle', 'emote-yes'], 210, { kind: 'operator', name: 'Gus', role: 'Ride operator · Vibe Land', color: '#8a6cf0', rides: [['The roller coaster', 'coaster'], ['The Ferris wheel', 'wheel'], ['The drop tower', 'drop'], ['The carousel', 'carousel']] });
  for (const [x, z, r] of [[-20, 20, 0], [20, 4, 90], [-50, 6, 0], [44, -30, 0]]) { model('bench', x, z, r, 1); solid(x, z, 2.2, 0.8, 0.6); }
  for (const [x, z] of [[-56, 30], [-56, -34], [56, 32], [-20, -36], [60, -36]]) { model('tree_large', x, z, (x * z) % 360, 1); solid(x, z, 0.8, 0.8, 4); }
  for (let i = 0; i < 9; i++) { const x = -48 + i * 12; cyl(0.08, 0.1, 5, steel, x, 2.5, 30, 6); for (let k = 1; k < 6; k++) bulb(root, x + k * 2, 4.6 - Math.sin(k / 6 * Math.PI) * 0.8, 30, COLS[(i + k) % 5]); }

  const bulbSets = [...bulbs].map(([parent, list]) => { const im = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), list.length);
    list.forEach(([x, y, z], i) => { im.setMatrixAt(i, m4.makeTranslation(x, y, z)); im.setColorAt(i, COLV[i % 5]); }); parent.add(im); return im; });
  const glow = (x, y, z, color, power, range, parent = root) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.light = { color, power, range }; parent.add(o); };
  glow(0, 9, 32.6, '#F2C06B', 40, 16);
  glow(FW.x, FW.y - 6, FW.z + 3, '#ff8fd0', 70, 26);
  glow(CA.x, 5.4, CA.z, '#ffd0e8', 55, 16);
  glow(-16, 2.8, 15, '#ff7cc0', 16, 9); glow(-8, 2.8, 15, '#F2C06B', 16, 9); glow(12, 2.8, 31, '#4f8fe6', 16, 9);
  for (const x of [-42, -18, 6, 30]) glow(x, 4.2, 30, '#ffcf6b', 22, 12);
  glow(DT.x, DT.h + 1.5, DT.z, '#ff4f4f', 40, 22);
  K.freeze([wheel, ...gondolas, spinner, ring, ...train]);
  const ringToss = K.toWorld(12, 32.4);

  let tt = 0, chase = 0;
  function update(dt, t) {
    tt = t;
    wheel.rotation.z = fwAngle(t);
    gondolas.forEach((g, i) => g.position.copy(gondolaPos(i, t)));
    spinner.rotation.y = -t / CA.period * Math.PI * 2;
    horses.forEach((h, i) => { h.position.y = 1.2 + Math.sin(t * 2.2 + i * 1.3) * 0.35; });
    ring.position.y = dropY(t);
    // the train: slow up the lift hill, fast down the drops
    const sp = speedAt(track.getPointAt(cu).y); cu = (cu + sp * dt / TL) % 1;
    if (coasterRide.state) coasterRide.state.dist += sp * dt;
    train.forEach((c, k) => { const u = (cu - k * 2.4 / TL + 1) % 1, p = track.getPointAt(u), tn = track.getTangentAt(u); c.position.copy(p); c.userData.yaw = Math.atan2(tn.x, tn.z); c.rotation.set(0, c.userData.yaw, 0); c.rotateX(-Math.asin(Math.max(-1, Math.min(1, tn.y)))); });
    K.updatePeople(dt);
    chase += dt; if (chase > 0.18) { chase = 0; const k = Math.floor(t * 5.5); for (const im of bulbSets) { for (let i = 0; i < im.count; i++) im.setColorAt(i, COLV[(i + k) % 5]); im.instanceColor.needsUpdate = true; } }
  }
  // world space versions of each ride's gate and exit
  for (const r of rides) { r.gateW = K.toWorld(...r.gate); r.exitW = K.toWorld(...r.exit); }
  function seat(ride, st) {
    const s = ride.seat(st, tt);
    root.updateMatrixWorld(true);
    const pos = ride.id === 'carousel' ? s.pos : root.localToWorld(s.pos.clone());
    const face = ride.id === 'carousel' ? s.face : s.face + root.rotation.y;
    return { pos, face, done: s.done };
  }
  const coasterRide = rides.find(r => r.id === 'coaster');
  return { root, update, spots: K.spots, rides, seat, time: () => tt, ringToss, dock: K.toWorld(0, ID / 2 - 1.5), sky: K.toWorld(0, 0, 24) };
}
