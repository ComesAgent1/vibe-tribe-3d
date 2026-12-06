// Islands to explore, not projects: Lighthouse Point to the north (a striped lighthouse you can
// climb, a sea arch, tide pools, a picnic lawn) and Palm Cove to the south (a sandy beach with
// palms, hammocks, a campfire, a volleyball court and a coconut shack). Plus small sand islets
// dotted round the river, reachable by boat.
import * as THREE from 'three';
import { kit } from './places.js';

export const LIGHTHOUSE_SIZE = { w: 76, d: 56 }, COVE_SIZE = { w: 92, d: 58 };
const rockMat = new THREE.MeshStandardMaterial({ color: '#8f8a80', roughness: 1, flatShading: true });
const trunkMat = new THREE.MeshStandardMaterial({ color: '#9a6b45', roughness: 1 });
const frondMat = new THREE.MeshStandardMaterial({ color: '#3f9a4f', roughness: 0.9, side: THREE.DoubleSide, flatShading: true });

// a palm: a curved, ringed trunk and drooping fronds
export function palm(parent, x, z, h = 6, lean = 0.5, turn = 0, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g);
  const n = 7; let px = 0, py = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - u * 0.06, 0.24 - u * 0.06, h / n + 0.05, 7), trunkMat);
    const nx = lean * u * u * h * 0.35; seg.position.set((px + nx) / 2, py + h / n / 2, 0); seg.rotation.z = -Math.atan2(nx - px, h / n);
    seg.castShadow = true; g.add(seg); px = nx; py += h / n;
  }
  const top = new THREE.Group(); top.position.set(px, py, 0); g.add(top);
  for (let k = 0; k < 7; k++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 4, 1, true), frondMat); f.scale.set(1, 1, 0.18);
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2; top.add(piv);
    f.rotation.z = -Math.PI / 2 - 0.45; f.position.set(1.5, -0.45, 0); f.castShadow = true; piv.add(f);
  }
  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshStandardMaterial({ color: '#6b4a2c' }));
  for (let k = 0; k < 3; k++) { const c = nut.clone(); c.position.set(Math.cos(k * 2.1) * 0.28, -0.25, Math.sin(k * 2.1) * 0.28); top.add(c); }
  return g;
}

const texOf = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };

// ================================================================ Lighthouse Point
export function buildLighthouse(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, model, npc, spot } = K, tag = ctx.tag;
  const { w: IW, d: ID } = LIGHTHOUSE_SIZE;
  const label = tag('Lighthouse Point', 'tag room'); label.position.set(-18, 27, -12); root.add(label);
  box(4, 0.06, ID / 2 + 6, M('#d9c9a3', { roughness: 1 }), 0, 0.03, ID / 4 - 3);   // the path up from the pier

  // the lighthouse: a stone base, five striped bands, a gallery, the lamp room and a turning beam
  const LH = { x: -18, z: -12 }, white = M('#f4f1e9'), red = M('#d9443d');
  cyl(4.2, 4.6, 2, M('#b8b2a6', { flatShading: true }), LH.x, 1, LH.z, 8); solid(LH.x, LH.z, 8.4, 8.4, 2);
  for (let i = 0; i < 5; i++) { const r0 = 3.2 - i * 0.16; cyl(r0 - 0.16, r0, 3.2, i % 2 ? red : white, LH.x, 2 + 1.6 + i * 3.2, LH.z, 20); }
  solid(LH.x, LH.z, 6.4, 6.4, 18);
  cyl(3.7, 3.7, 0.35, M('#2b2f36'), LH.x, 18.2, LH.z, 24);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.06, 6, 40).rotateX(Math.PI / 2), M('#2b2f36')); rail.position.set(LH.x, 19.2, LH.z); root.add(rail);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; box(0.06, 1, 0.06, M('#2b2f36'), LH.x + Math.cos(a) * 3.6, 18.7, LH.z + Math.sin(a) * 3.6); }
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd66b', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  cyl(1.7, 1.7, 2.4, lampMat, LH.x, 19.6, LH.z, 16).userData.light = { color: '#ffe3a0', power: 140, range: 36 };
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.8, 16), red); roof.position.set(LH.x, 21.7, LH.z); root.add(roof);
  box(1.6, 2.6, 0.2, M('#3a2b20'), LH.x, 3.3, LH.z + 3.1);   // the door
  const beam = new THREE.Group(); beam.position.set(LH.x, 19.6, LH.z); root.add(beam);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.2, 46, 20, 1, true), beamMat); c.rotation.z = s * Math.PI / 2; c.position.x = s * 23.5; beam.add(c); }

  // the sea arch at the far point, with rocks round it
  const ARCH = { x: 24, z: -20 };
  const arch = new THREE.Mesh(new THREE.TorusGeometry(6.5, 2.1, 6, 12, Math.PI), rockMat); arch.position.set(ARCH.x, 0, ARCH.z); arch.rotation.y = 0.5; arch.castShadow = true; root.add(arch);
  for (const s of [-1, 1]) solid(ARCH.x + Math.cos(0.5) * 6.5 * s, ARCH.z - Math.sin(0.5) * 6.5 * s, 4, 4, 6);
  const rocks = [[30, -8, 2.4], [14, -24, 1.8], [33, -22, 3], [-34, -20, 2.2], [-30, 14, 1.6], [34, 12, 2]];
  for (const [x, z, r] of rocks) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat); m.position.set(x, r * 0.35, z); m.rotation.set(x, z, 0); m.castShadow = true; root.add(m); solid(x, z, r * 1.5, r * 1.5, r); }
  // tide pools
  const poolMat = new THREE.MeshStandardMaterial({ color: '#3fa3b8', roughness: 0.15, metalness: 0.1 });
  for (const [x, z, r] of [[8, -22, 2.2], [3, -19, 1.4], [-4, -23, 1.8]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18).rotateX(-Math.PI / 2), poolMat); m.position.set(x, 0.05, z); root.add(m); }
  spot('view', 6, -16, Math.PI, { label: 'Look into the tide pools' });

  // a picnic lawn with blankets, baskets and a bench facing the sea
  const check = texOf(128, 128, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#f4f1e9' : '#d9443d'; x.fillRect(i * 16, j * 16, 16, 16); } });
  check.magFilter = THREE.NearestFilter;
  for (const [x, z, r] of [[10, 6, 0.3], [20, 12, -0.4], [-4, 14, 0.1]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: check, roughness: 1 })); b.position.set(x, 0.05, z); b.rotation.y = r; b.receiveShadow = true; root.add(b);
    box(0.8, 0.5, 0.55, M('#b5884f'), x + 0.9, 0.3, z - 0.8);
    spot('eat', x - 0.6, z + 0.4, Math.PI, { label: 'Have a picnic' });
  }
  for (const [x, z, r] of [[-6, -14, 180], [16, -12, 180]]) { model('bench', x, z, r, 1); solid(x, z, 2.2, 0.8, 0.6); spot('view', x, z + 0.9, Math.PI, { label: 'Watch the sea' }); }
  for (const [x, z] of [[-32, 4], [-26, 20], [30, 22], [-8, 24], [26, -2]]) { model('tree_large', x, z, x * 7, 1); solid(x, z, 0.8, 0.8, 4); }
  for (const [x, z] of [[-12, 4], [4, 22], [-24, 8], [18, 20]]) model('bush', x, z, x * 13, 2);
  npc('avatar_male_d', LH.x + 2.6, LH.z + 5.2, Math.PI * 0.85, ['idle', 'emote-yes'], 30, { kind: 'keeper', name: 'Marlo', role: 'Lighthouse keeper', color: '#d9443d' });

  // climbing the lighthouse is a "ride": a slow walk round the gallery, then back down
  const rides = [{ id: 'lighthouse', name: 'the lighthouse gallery', gate: [LH.x, LH.z + 5.4], exit: [LH.x + 2.4, LH.z + 6.4], duration: 26, anim: 'idle', label: 'Climb the lighthouse',
    board(t) { return { t0: t }; },
    seat(st, t) { const a = Math.PI / 2 + (t - st.t0) * 0.24, r = 3.05; return { pos: new THREE.Vector3(LH.x + Math.cos(a) * r, 18.38, LH.z + Math.sin(a) * r), face: Math.atan2(Math.cos(a), Math.sin(a)) }; } }];
  for (const r of rides) { r.gateW = K.toWorld(...r.gate); r.exitW = K.toWorld(...r.exit); }

  // fishing off the rocks: three spots on the north and side shores
  const fishSpots = [[0, -ID / 2 + 1.4, Math.PI], [-IW / 2 + 1.4, -6, -Math.PI / 2], [IW / 2 - 1.4, 4, Math.PI / 2]].map(([x, z, f]) => {
    const dx = Math.sin(f), dz = Math.cos(f);
    return { kind: 'fish', pos: K.toWorld(x, z), face: ctx.yaw + f, cast: K.toWorld(x + dx * 5, z + dz * 5).setY(0), label: 'Fish here', radius: 1.8 };
  });

  K.freeze([beam]);
  let tt = 0;
  function update(dt, t) { tt = t; beam.rotation.y = t * 0.6; beamMat.opacity = 0.03 + 0.32 * (ctx.night?.() || 0); lampMat.emissiveIntensity = 0.6 + 2.4 * (ctx.night?.() || 0); K.updatePeople(dt); }
  function seat(ride, st) { const s = ride.seat(st, tt); root.updateMatrixWorld(true); return { pos: root.localToWorld(s.pos.clone()), face: s.face + root.rotation.y, done: s.done }; }
  return { root, update, spots: K.spots, fishSpots, rides, seat, time: () => tt, dock: K.toWorld(0, ID / 2 - 1.5) };
}

// ================================================================ Palm Cove
export function buildCove(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, npc, spot } = K, tag = ctx.tag;
  const { w: IW, d: ID } = COVE_SIZE;
  const label = tag('Palm Cove', 'tag room'); label.position.set(0, 14, 0); root.add(label);

  // palms all round the edge, a few inland
  const palms = [];
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, x = Math.cos(a) * (IW / 2 - 6), z = Math.sin(a) * (ID / 2 - 6);
    if (z > ID / 2 - 12 && Math.abs(x) < 8) continue;   // keep the pier clear
    palms.push([x, z]); palm(root, x, z, 6 + (i % 3), 0.6 + (i % 2) * 0.4, -a + Math.PI); solid(x, z, 0.7, 0.7, 5);
  }
  for (const [x, z] of [[-12, -4], [14, -10], [-26, 6]]) { palm(root, x, z, 7.5, 0.4, x); solid(x, z, 0.7, 0.7, 5); }

  // hammocks strung between posts
  const hammockMat = M('#e6a14a', { side: THREE.DoubleSide });
  for (const [x, z, r] of [[-30, -12, 0.2], [28, -14, -0.3]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; root.add(g);
    for (const dx of [-2.2, 2.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 6), trunkMat); p.position.set(dx, 1.2, 0); g.add(p); }
    const sling = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.2, 12, 1, true, Math.PI * 0.75, Math.PI * 0.5), hammockMat); sling.rotation.z = Math.PI / 2; sling.scale.set(1, 1, 0.55); sling.position.y = 1.85; g.add(sling);
    solid(x, z, 4.6, 1, 1.2);
    spot('nap', x + Math.sin(r) * 0.9, z + Math.cos(r) * 0.9, r, { label: 'Swing in the hammock' });
  }

  // the campfire: a ring of stones, logs to sit on, a flickering flame
  const CF = { x: -8, z: 10 };
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat); m.position.set(CF.x + Math.cos(a) * 1.1, 0.2, CF.z + Math.sin(a) * 1.1); root.add(m); }
  for (const a of [0.5, 2.6]) { const l = cyl(0.12, 0.12, 1.5, trunkMat, CF.x, 0.25, CF.z, 6); l.rotation.set(Math.PI / 2, a, 0.4); }
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.9 });
  const flames = [0, 1, 2].map(k => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.45 - k * 0.1, 1.4 - k * 0.25, 7), k ? new THREE.MeshBasicMaterial({ color: k === 1 ? '#ff7a2e' : '#ffe28a', transparent: true, opacity: 0.85 }) : flameMat); f.position.set(CF.x + (k - 1) * 0.15, 0.75, CF.z + (k % 2) * 0.12); root.add(f); return f; });
  solid(CF.x, CF.z, 2.2, 2.2, 0.6);
  flames[0].userData.light = { color: '#ff9a40', power: 45, range: 15, flicker: true, y: 0.5 };
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.4, x = CF.x + Math.cos(a) * 3.2, z = CF.z + Math.sin(a) * 3.2;
    const log = cyl(0.28, 0.28, 1.8, trunkMat, x, 0.28, z, 8); log.rotation.set(0, -a, Math.PI / 2);
    spot('campfire', x, z, Math.atan2(CF.x - x, CF.z - z), { label: 'Sit by the campfire' });
  }

  // beach volleyball: a lighter court, a net, a ball
  const VB = { x: 22, z: 8 };
  box(18, 0.04, 9, M('#f3e6c4', { roughness: 1 }), VB.x, 0.02, VB.z);
  for (const s of [-1, 1]) { cyl(0.08, 0.08, 2.6, M('#f4f1e9'), VB.x, 1.3, VB.z + s * 4.6, 6); solid(VB.x, VB.z + s * 4.6, 0.3, 0.3, 2.6); }
  const net = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1, 1, 1), new THREE.MeshBasicMaterial({ map: texOf(256, 32, (x, w, h) => { x.strokeStyle = '#f4f1e9'; x.lineWidth = 2; for (let i = 0; i < w; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 8) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } x.fillStyle = '#f4f1e9'; x.fillRect(0, 0, w, 4); }), transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 }));
  net.position.set(VB.x, 2.1, VB.z); net.rotation.y = Math.PI / 2; root.add(net);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), M('#f2d34a')); root.add(ball);
  spot('volley', VB.x - 4.5, VB.z, Math.PI / 2, { label: 'Play beach volleyball' });
  spot('volley', VB.x + 4.5, VB.z, -Math.PI / 2, { label: 'Play beach volleyball' });

  // the Coco Shack: a bamboo hut that sells coconuts
  const SH = { x: -26, z: -2 };
  box(6, 1.2, 2.2, M('#c99a5b'), SH.x, 0.6, SH.z); solid(SH.x, SH.z, 6, 2.2, 1.2);
  for (const dx of [-2.8, 2.8]) for (const dz of [-1.6, 1.0]) cyl(0.12, 0.12, 3.4, trunkMat, SH.x + dx, 1.7, SH.z + dz, 6);
  const thatch = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.8, 4), M('#d8b86a', { flatShading: true })); thatch.rotation.y = Math.PI / 4; thatch.scale.set(1.3, 1, 0.75); thatch.position.set(SH.x, 4.2, SH.z - 0.3); root.add(thatch);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), new THREE.MeshBasicMaterial({ map: texOf(512, 104, (x, w, h) => { x.fillStyle = '#2f7a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '800 62px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COCO SHACK', w / 2, h / 2 + 4); }) }));
  sg.position.set(SH.x, 2.9, SH.z + 1.05); root.add(sg);
  npc('avatar_female_e', SH.x, SH.z - 1.4, 0, ['idle', 'interact-right'], 150, { kind: 'vendor', name: 'Kai', role: 'Coco Shack · Palm Cove', color: '#2f7a4a', menu: [['A fresh coconut', 'drink'], ['Grilled corn', 'eat']] });
  spot('drink', SH.x, SH.z + 2, Math.PI, { label: 'Order a coconut' });

  // loungers and umbrellas facing the sea (north edge of the cove, away from the pier)
  for (let i = 0; i < 4; i++) {
    const x = -12 + i * 8, z = -ID / 2 + 8;
    box(0.9, 0.25, 2.2, M('#f4f1e9'), x, 0.4, z); const back = box(0.9, 0.9, 0.12, M('#f4f1e9'), x, 0.75, z + 1.05); back.rotation.x = -0.6;
    cyl(0.05, 0.05, 2.8, M('#5b6470'), x + 1, 1.4, z, 6);
    const um = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 10), M(['#e5484d', '#4f8fe6', '#F2C06B', '#5fe08a'][i])); um.position.set(x + 1, 2.9, z); root.add(um);
    solid(x, z, 0.9, 2.2, 0.5);
    spot('nap', x, z - 1.6, Math.PI, { label: 'Sunbathe' });
  }
  // a lifeguard tower and some surfboards in the sand
  const LG = { x: 34, z: -16 };
  for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) cyl(0.1, 0.1, 3, M('#f4f1e9'), LG.x + dx, 1.5, LG.z + dz, 6);
  box(2.4, 0.2, 2.4, M('#f4f1e9'), LG.x, 3.1, LG.z); box(2.4, 1.2, 0.12, M('#e5484d'), LG.x, 3.8, LG.z - 1.15); solid(LG.x, LG.z, 2.4, 2.4, 3);
  for (const [x, z, c, r] of [[-36, 2, '#4f8fe6', 0.2], [-37, 4.5, '#ff7cc0', -0.15], [-35, 7, '#F2C06B', 0.1]]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 2.2, 4, 10), M(c)); b.scale.z = 0.25; b.position.set(x, 1.3, z); b.rotation.set(0, Math.PI / 2, r); root.add(b); }
  npc('avatar_male_c', LG.x - 1.8, LG.z + 2, Math.PI, ['idle', 'emote-yes'], 10, { kind: 'lifeguard', name: 'Reef', role: 'Lifeguard · Palm Cove', color: '#e5484d' });

  const fishSpots = [[-IW / 2 + 1.6, -14, -Math.PI / 2], [IW / 2 - 1.6, 14, Math.PI / 2], [-20, -ID / 2 + 1.6, Math.PI]].map(([x, z, f]) => {
    const dx = Math.sin(f), dz = Math.cos(f);
    return { kind: 'fish', pos: K.toWorld(x, z), face: ctx.yaw + f, cast: K.toWorld(x + dx * 5, z + dz * 5).setY(0), label: 'Fish here', radius: 1.8 };
  });

  K.freeze([ball, ...flames]);
  let tt = 0;
  function update(dt, t) {
    tt = t; K.updatePeople(dt);
    flames.forEach((f, k) => { f.scale.set(1 + Math.sin(t * 9 + k) * 0.08, 1 + Math.sin(t * 13 + k * 2) * 0.18, 1); });
    const n = ctx.night?.() || 0; flameMat.opacity = 0.75 + 0.25 * n;
    // the ball goes back and forth over the net
    const u = (t * 0.45) % 2, s = u < 1 ? u : 2 - u; ball.position.set(VB.x - 4 + s * 8, 1.2 + Math.sin(s * Math.PI) * 3.4, VB.z + Math.sin(t * 0.7) * 1.5);
  }
  return { root, update, spots: K.spots, fishSpots, rides: [], dock: K.toWorld(0, ID / 2 - 1.5) };
}

// ================================================================ small islets
// A sandy islet with a palm or two and a rock: built in world space, on land the caller added.
export function decorateIslet(scene, x, z, yaw, seed, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g);
  const n = 1 + (seed % 3);
  for (let i = 0; i < n; i++) palm(g, -3 + i * 3.2, (i % 2 ? 1.5 : -1.2), 5 + ((seed + i) % 3), 0.5 + (i % 2) * 0.5, seed + i * 2);
  const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + (seed % 2) * 0.6, 0), rockMat); r.position.set(3.4, 0.6, -1.4); r.rotation.set(seed, seed * 2, 0); g.add(r);
  return g;
}
