// Two more places on the far bank, built like the arcade: Vibe Gym & Spa (a walled building with
// a gym hall and a spa: weights, punching bags, treadmills, mats, showers, hot tub; pool outside) and Club Vibe (an open-air club with a DJ
// booth, a light-up dance floor under a disco ball, a karaoke stage and a bar). Each returns
// activity spots (js/activities.js) in world space and an update() for its moving parts.
import * as THREE from 'three';

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return Object.assign(t, { cv });
};

export function kit(ctx) {
  const { scene, spawn, addBox, L, center, yaw, cache, paint } = ctx;
  const root = new THREE.Group(); root.position.set(center.x, L, center.z); root.rotation.y = yaw; scene.add(root);
  root.updateMatrixWorld(true);
  const toWorld = (x, z, y = 0) => root.localToWorld(new THREE.Vector3(x, y, z));
  const solid = (x, z, w, d, top) => {
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => toWorld(x + a, z + b));
    addBox({ minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)), bottom: 0, top: L + top });
  };
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const box = (w, h, d, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 16, parent = root) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const model = (id, x, z, rotDeg = 0, s = 1, y = 0) => { const o = spawn(id); o.position.set(x, y, z); o.rotation.y = THREE.MathUtils.degToRad(rotDeg); o.scale.setScalar(s); root.add(o); return o; };
  const people = [];
  const npc = (id, x, z, face, anims, hue, info) => {
    const o = spawn(id); o.scale.setScalar(2.5); o.position.set(x, 0.06, z); o.rotation.y = face; root.add(o); paint?.(o, hue ?? (x * 53 + 200) % 360, 1.2);
    const mx = new THREE.AnimationMixer(o);
    const clips = anims.map(a => THREE.AnimationClip.findByName(cache[id].animations, a) || THREE.AnimationClip.findByName(cache[id].animations, 'idle')).filter(Boolean);
    const acts = clips.map(c => mx.clipAction(c)); acts[0]?.play(); mx.update(0.01);
    if (info) o.userData.npc = info;
    people.push({ o, mx, acts, cur: 0, t: Math.random() * 2, face }); return o;
  };
  // a spot in local coordinates: localFace is the direction you face (0 = toward the plaza side, +z)
  const spots = [];
  const spot = (kind, x, z, localFace, extra = {}) => spots.push({ kind, pos: toWorld(x, z, extra.y || 0), face: yaw + localFace, ...extra, ...(extra.anchor ? { anchor: toWorld(extra.anchor[0], extra.anchor[2], extra.anchor[1]) } : {}) });
  const sign = (text, sub, w, h, colors) => {
    const tex = canvasTex(1024, 256, (x, cw, ch) => {
      x.clearRect(0, 0, cw, ch); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = colors[0]; x.shadowBlur = 36; x.fillStyle = colors[1]; x.font = '900 128px system-ui'; x.fillText(text, cw / 2, ch / 2 + 18);
      if (sub) { x.shadowColor = colors[2]; x.shadowBlur = 16; x.fillStyle = '#ffffff'; x.font = '700 40px system-ui'; x.fillText(sub, cw / 2, 34); }
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), mat };
  };
  function updatePeople(dt) {
    for (const p of people) {
      p.t += dt; p.mx.update(dt);
      if (p.acts.length > 1 && p.t > 1.6) { p.t = 0; const n = (p.cur + 1) % p.acts.length; p.acts[n].reset().fadeIn(0.2).play(); p.acts[p.cur].fadeOut(0.2); p.cur = n; }
    }
  }
  // static parts never move: skip their matrix maths, but keep people and anything flagged live
  function freeze(live = []) {
    root.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    for (const p of people) p.o.traverse(o => { o.matrixAutoUpdate = true; });
    for (const o of live) o.traverse(c => { c.matrixAutoUpdate = true; });
  }
  return { root, toWorld, solid, M, box, cyl, model, npc, spot, spots, sign, updatePeople, freeze };
}

// ------------------------------------------------------------------ Vibe Gym & Spa
export function buildGym(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, model, npc, spot } = K, tag = ctx.tag;
  const hd = 14;                       // the yard runs to z = +14 (the arch); the building fills the back
  const W = 34, D = 18, H = 5.6, T = 0.35, bx = 0, bz = -5;   // building: x -17..17, z -14..4
  const front = bz + D / 2, back = bz - D / 2, left = -W / 2, right = W / 2, SPA_X = 9.5;
  // yard: rubber path to the door, a timber terrace, the arch with the sign
  box(36, 0.06, 28, M('#5b6470', { roughness: 1 }), 0, 0.03, 0);
  box(4.4, 0.07, 9.6, M('#4a5260', { roughness: 1 }), 0, 0.035, 8.8);
  const steel = M('#2f3640', { metalness: 0.4, roughness: 0.5 });
  for (const x of [-6, 6]) { box(0.5, 5, 0.5, steel, x, 2.5, hd - 1); solid(x, hd - 1, 0.5, 0.5, 5); }
  box(12.6, 1.6, 0.4, steel, 0, 4.7, hd - 1);
  const s = K.sign('VIBE GYM', '& SPA', 11, 2.75, ['#72C6BD', '#9ff7e9', '#F2C06B']); s.mesh.position.set(0, 4.7, hd - 0.75); root.add(s.mesh);
  const s2 = s.mesh.clone(); s2.position.z = hd - 1.25; s2.rotation.y = Math.PI; root.add(s2);
  const label = tag('Vibe Gym &amp; Spa', 'tag room'); label.position.set(0, 10, bz); root.add(label);

  // ---- the building: concrete walls with a turquoise band, a glass front, high windows, a roof that lifts when you go in
  const hall = new THREE.Group(); root.add(hall);
  const pieces = [];
  const piece = (w, h, d, mat, x, y0, z, isSolid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat); m.position.set(x, y0, z);
    m.castShadow = !mat.transparent; m.receiveShadow = true; m.userData = { bottom: y0, h }; hall.add(m); pieces.push(m);
    if (isSolid && y0 < 1.2) solid(x, z, w, d, y0 + h);
    return m;
  };
  const concrete = M('#e6e9ec', { roughness: 0.9 }), band = M('#2f9c95'), trim = M('#3a424d');
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.26, roughness: 0.05 });
  // floors: gym rubber, spa tiles
  box(SPA_X - left, 0.07, D, M('#3d444f', { roughness: 1 }), (left + SPA_X) / 2, 0.035, bz);
  const tileTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#d6eef3'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#b5d7df'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 128); x.moveTo(0, i * 32); x.lineTo(128, i * 32); x.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 9); return t; })();
  box(right - SPA_X, 0.075, D, new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.5 }), (SPA_X + right) / 2, 0.037, bz);
  for (const x of [-12, -4]) box(0.08, 0.08, D - 1, M('#F2C06B'), x, 0.045, bz);
  // back and side walls, each with a turquoise band and a strip of high windows
  for (const [w, d, x, z] of [[W, T, 0, back + T / 2], [T, D, left + T / 2, bz], [T, D, right - T / 2, bz]]) {
    piece(w, 3.2, d, concrete, x, 0, z);
    piece(w, 0.35, d + 0.02, band, x, 3.2, z, false);
    piece(w, 1.2, d * 0.4, glass, x, 3.55, z, false);
    piece(w, H - 4.75, d, concrete, x, 4.75, z, false);
  }
  // glass front with mullions and a door in the middle (x -2..2)
  for (let x = left + 1.7; x < right - 1; x += 3.4) {
    const door = Math.abs(x) < 2.2;
    if (!door) { piece(3.3, H - 1.6, 0.1, glass, x, 0.6, front - 0.1); piece(3.4, 0.6, 0.3, trim, x, 0, front - 0.1); }
    if (Math.abs(x - 1.7) > 0.1) { piece(0.22, H, 0.3, trim, x - 1.7, 0, front - 0.1, false); solid(x - 1.7, front - 0.1, 0.25, 0.3, H); }   // no post in the doorway
  }
  piece(W, 0.9, 0.3, trim, 0, H - 0.9, front - 0.1, false);
  box(4.2, 0.12, 2.6, trim, 0, H - 0.4, front + 1.2);                      // canopy over the door
  // partition between gym and spa, with a doorway (z -1..2)
  piece(T, 3.2, 12.6, concrete, SPA_X, 0, back + 6.3);
  piece(T, 3.2, 1.6, concrete, SPA_X, 0, front - 0.8);
  piece(T, H - 3.2, D, concrete, SPA_X, 3.2, bz, false);
  // roof with a sign facing the yard
  const roof = new THREE.Group(); roof.position.y = H; hall.add(roof);
  box(W + 0.6, 0.4, D + 0.6, trim, 0, 0.2, bz, roof);
  box(W - 2, 0.1, D - 2, M('#c9d1d9'), 0, 0.45, bz, roof);
  const rs = K.sign('VIBE GYM', '& SPA', 13, 3.2, ['#72C6BD', '#9ff7e9', '#F2C06B']); rs.mesh.position.set(0, 2.1, front + 0.35); roof.add(rs.mesh);
  box(13.4, 0.3, 0.4, trim, 0, 0.55, front + 0.15, roof);

  // ---- gym hall: weights, boxing, treadmills, mats and the trainer
  box(6, 1.1, 0.8, steel, -11, 0.55, -12.6); solid(-11, -12.6, 6, 0.8, 1.1);
  for (let i = 0; i < 5; i++) model('dumbbell', -13.4 + i * 1.2, -12.6, 0, 0.8, 1.1);
  for (const x of [-14, -9]) { model('mat', x, -8.6, 90, 0.9, 0.07); spot('lift', x, -8.4, 0, { label: 'Lift weights' }); }
  model('bench', -11.5, -5.6, 0, 1); solid(-11.5, -5.6, 2.2, 0.8, 0.6);
  for (const x of [-3, 3]) { box(0.25, 4.2, 0.25, steel, x, 2.1, -11); solid(x, -11, 0.3, 0.3, 4.2); }
  box(6.5, 0.25, 0.25, steel, 0, 4.2, -11);
  const bags = [];
  for (const x of [-1.4, 1.4]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 4.05, -11); root.add(pivot);
    cyl(0.02, 0.02, 1.6, M('#9aa4ae', { metalness: 0.7 }), 0, -0.8, 0, 6, pivot);
    cyl(0.36, 0.33, 1.5, M('#c8402f'), 0, -2.3, 0, 18, pivot);
    cyl(0.37, 0.37, 0.1, M('#1d1f24'), 0, -1.6, 0, 18, pivot);
    bags.push(pivot); solid(x, -11, 0.75, 0.75, 3);
    spot('box', x, -9.9, Math.PI, { label: 'Hit the punching bag' });
  }
  for (const x of [5.4, 7.6]) {
    box(1.2, 0.24, 2.6, steel, x, 0.12, -10.2); solid(x, -10.2, 1.2, 2.6, 0.25);
    box(0.95, 0.03, 2.2, M('#1b1e23', { roughness: 1 }), x, 0.255, -10.1);
    for (const dx of [-0.52, 0.52]) box(0.07, 1.25, 0.07, steel, x + dx, 0.85, -11.35);
    const con = box(1.1, 0.4, 0.16, M('#20242b'), x, 1.42, -11.32); con.rotation.x = -0.5;
    box(0.8, 0.22, 0.02, new THREE.MeshBasicMaterial({ color: '#72C6BD' }), x, 1.46, -11.22).rotation.x = -0.5;
    spot('run', x, -9.8, Math.PI, { y: 0.25, label: 'Run on the treadmill' });
  }
  for (const x of [-10, -6]) { model('mat', x, -1.6, 0, 1, 0.07); spot('jacks', x, -1.6, 0, { label: 'Do jumping jacks' }); }
  npc('avatar_male_g', -8, 1.6, Math.PI, ['emote-yes', 'jump'], 30, { kind: 'trainer', name: 'Coach Rui', role: 'Trainer · Vibe Gym', color: '#2f9c95' });
  box(0.6, 1.0, 0.6, M('#e9edf1'), 6.5, 0.5, 2.6); solid(6.5, 2.6, 0.6, 0.6, 1.0);
  model('water_bottle', 6.5, 2.6, 0, 1.6, 1.0);
  spot('drink', 5.3, 2.6, Math.PI / 2, { label: 'Drink some water' });
  for (const [x, z] of [[-16, -13], [-16, 3], [3.5, -13]]) model('potted_plant', x, z, 0, 1.4);
  // a mirror wall behind the weights
  piece(10, 2.2, 0.05, new THREE.MeshStandardMaterial({ color: '#dfe8ee', metalness: 0.9, roughness: 0.08 }), -11, 0.9, back + T + 0.03, false);

  // ---- spa: three showers, a hot tub and lockers
  const chrome = M('#c9d1d9', { metalness: 0.8, roughness: 0.25 });
  for (const [i, z] of [-11, -7.8, -4.6].entries()) {
    box(1.8, 0.05, 1.8, M('#bfe3ea', { roughness: 0.4 }), 15.6, 0.1, z);
    box(0.12, 2.9, 0.12, chrome, 16.4, 1.45, z); solid(16.4, z, 0.2, 0.2, 2.9);
    box(0.8, 0.06, 0.06, chrome, 16.0, 2.85, z);
    cyl(0.22, 0.16, 0.08, chrome, 15.6, 2.8, z, 14);
    box(1.8, 2.3, 0.06, glass, 15.6, 1.2, z + 1.6); solid(15.6, z + 1.6, 1.8, 0.1, 2.3);
    spot('shower', 15.5, z, Math.PI / 2, { label: 'Take a shower', anchor: [15.6, 2.72, z] });
  }
  box(7, 2.3, 0.7, new THREE.MeshStandardMaterial({ color: '#5b7f99', roughness: 0.6 }), 12.6, 1.15, -13.3); solid(12.6, -13.3, 7, 0.7, 2.3);
  for (let i = 0; i < 8; i++) box(0.04, 2.1, 0.02, M('#3d566b'), 9.6 + i * 0.85, 1.15, -12.94);
  const wood = M('#8a5a36');
  cyl(2.2, 2.3, 0.5, wood, 13.4, 0.25, -0.4, 28); solid(13.4, -0.4, 4.0, 4.0, 0.5);   // low enough to step onto
  const tubWater = cyl(1.9, 1.9, 0.04, new THREE.MeshStandardMaterial({ color: '#5fd4d0', transparent: true, opacity: 0.8, roughness: 0.1 }), 13.4, 0.49, -0.4, 28);
  for (const x of [12.6, 14.2]) spot('tub', x, -0.4, Math.PI, { y: 0.5, label: 'Relax in the hot tub' });
  model('potted_plant', 16.2, 3, 0, 1.3);

  // ---- outside: the pool in the yard, lamps and plants
  box(10, 0.75, 6.2, M('#e9f2f5'), -10.5, 0.375, 8.6); solid(-10.5, 8.6, 10, 6.2, 0.75);
  const pool = box(9.2, 0.04, 5.4, new THREE.MeshStandardMaterial({ color: '#3fb6e8', transparent: true, opacity: 0.85, roughness: 0.05 }), -10.5, 0.72, 8.6);
  for (const x of [-15, -6]) model('lamp_floor', x, 12.6, 0, 1);
  for (const [x, z] of [[9, 7], [14, 7], [16.6, 12]]) model('potted_plant', x, z, 0, 1.4);
  model('bench', 11.5, 10, 0, 1); solid(11.5, 10, 2.2, 0.8, 0.6);

  K.freeze([...bags, tubWater, pool, roof]);
  let cut = 0;
  function update(dt, t, playerPos) {
    const local = root.worldToLocal(playerPos.clone());
    if (Math.abs(local.x) > 60 || Math.abs(local.z) > 60) return;
    bags.forEach((b, i) => { b.rotation.x = Math.sin(t * 1.6 + i) * 0.05; b.updateMatrix(); });
    tubWater.position.y = 0.49 + Math.sin(t * 3) * 0.01; tubWater.updateMatrix();
    pool.position.y = 0.72 + Math.sin(t * 1.3) * 0.008; pool.updateMatrix();
    K.updatePeople(dt);
    // inside: lift the roof away and lower the tall walls so the camera can see in
    const inside = local.x > left && local.x < right && local.z > back && local.z < front;
    const target = inside ? 1 : 0;
    if (Math.abs(cut - target) > 0.001) {
      cut += (target - cut) * Math.min(1, dt * 6); if (Math.abs(cut - target) < 0.01) cut = target;
      roof.position.y = H + cut * 30; roof.visible = cut < 0.95; roof.updateMatrix();
      for (const m of pieces) { if (m.userData.bottom >= 1.2) m.visible = cut < 0.5; else m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (1.2 - m.userData.bottom) / m.userData.h), cut); m.updateMatrix(); }
    }
  }
  return { root, update, spots: K.spots, dock: K.toWorld(0, hd + 14), entrance: K.toWorld(0, front + 2) };
}

// ------------------------------------------------------------------ Club Vibe
export function buildClub(ctx) {
  const K = kit(ctx), { root, solid, M, box, cyl, model, npc, spot } = K;
  const hd = 14;
  // dark deck with plank lines
  const deckTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2b2533'; x.fillRect(0, 0, w, h); x.strokeStyle = '#221d29'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } });
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(8, 7);
  box(36, 0.06, 30, new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.9 }), 0, 0.03, 0);
  // entrance: neon arch
  const steel = M('#1d1a24', { metalness: 0.5, roughness: 0.4 });
  for (const x of [-6.5, 6.5]) { box(0.6, 5.4, 0.6, steel, x, 2.7, hd - 1); solid(x, hd - 1, 0.6, 0.6, 5.4); }
  box(13.6, 1.8, 0.4, steel, 0, 5.1, hd - 1);
  const s = K.sign('CLUB VIBE', 'OPEN EVERY NIGHT', 12, 3, ['#ff4fa3', '#ff9ccf', '#4ff0ff']); s.mesh.position.set(0, 5.1, hd - 0.75); root.add(s.mesh);
  const label = ctx.tag('Club Vibe', 'tag room'); label.position.set(0, 9.5, 0); root.add(label);

  // dance floor: 5 x 5 tiles that change colour on the beat
  const FLOOR_COLORS = ['#ff4fa3', '#4ff0ff', '#F2C06B', '#8a6cf0', '#5fe08a', '#ff7a45'];
  const tiles = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const m = box(1.86, 0.05, 1.86, new THREE.MeshBasicMaterial({ color: FLOOR_COLORS[(i + j) % FLOOR_COLORS.length] }), -3.8 + i * 1.9, 0.085, -4.8 + j * 1.9);
    m.castShadow = false; tiles.push({ m, i, j });
  }
  solid(0, -1, 9.5, 9.5, 0.11);   // the floor is a step up you can walk on
  // truss, disco ball and four turning light beams
  for (const [x, z] of [[-5.4, -6.6], [5.4, -6.6], [-5.4, 4.2], [5.4, 4.2]]) { box(0.3, 6.2, 0.3, steel, x, 3.1, z); solid(x, z, 0.35, 0.35, 6.2); }
  box(11.1, 0.3, 0.3, steel, 0, 6.2, -6.6); box(11.1, 0.3, 0.3, steel, 0, 6.2, 4.2); box(0.3, 0.3, 11.1, steel, -5.4, 6.2, -1.2); box(0.3, 0.3, 11.1, steel, 5.4, 6.2, -1.2);
  box(11.1, 0.2, 0.2, steel, 0, 6.2, -1.2);
  const ballPivot = new THREE.Group(); ballPivot.position.set(0, 5.0, -1.2); root.add(ballPivot);
  cyl(0.02, 0.02, 1.1, M('#9aa4ae'), 0, 0.6, 0, 6, ballPivot);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: '#e6ecf2', metalness: 1, roughness: 0.15, flatShading: true, emissive: '#3a4250', emissiveIntensity: 0.4 }));
  ballPivot.add(ball);
  const beams = new THREE.Group(); ballPivot.add(beams);
  ['#ff4fa3', '#4ff0ff', '#F2C06B', '#8a6cf0'].forEach((c, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 18, 1, true).translate(0, -2.5, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.rotation.z = 0.55; const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; arm.add(cone); beams.add(arm);
  });
  for (const [x, z] of [[-1.9, -2.9], [1.9, -2.9], [-1.9, 0.9], [1.9, 0.9]]) spot('dance', x, z, 0, { label: 'Dance', y: 0.11 });

  // DJ booth on a riser at the back, with an equaliser wall
  box(9, 0.4, 4.4, M('#221d29'), 0, 0.2, -11.2); solid(0, -11.2, 9, 4.4, 0.4);
  box(4.4, 1.05, 1.1, M('#15121b'), 0, 0.92, -9.9); solid(0, -9.9, 4.4, 1.1, 1.45);
  box(4.5, 0.05, 1.2, M('#ff4fa3', { emissive: '#ff4fa3', emissiveIntensity: 0.8 }), 0, 0.44, -9.32).userData.light = { color: '#ff4fa3', power: 18, range: 10 };
  const platters = [];
  for (const x of [-1.3, 1.3]) { cyl(0.45, 0.45, 0.06, M('#2b2f36'), x, 1.48, -9.95, 20); const p = cyl(0.4, 0.4, 0.03, M('#111318'), x, 1.53, -9.95, 20); box(0.5, 0.012, 0.04, M('#F2C06B'), 0, 0.02, 0, p); platters.push(p); }
  box(0.9, 0.08, 0.6, M('#20242b'), 0, 1.49, -9.95);
  for (const x of [-4.8, 4.8]) { model('f_speaker', x, -11.6, 0, 1.9, 0.4); solid(x, -11.6, 0.7, 0.7, 2.8); }
  const eqTex = canvasTex(512, 200, () => {});
  const eq = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.5), new THREE.MeshBasicMaterial({ map: eqTex })); eq.position.set(0, 2.5, -13.3); root.add(eq);
  box(9.4, 3.9, 0.3, steel, 0, 2.5, -13.5); solid(0, -13.5, 9.4, 0.4, 4.4);
  spot('dj', 0, -10.9, 0, { y: 0.4, label: 'DJ a set' });

  // karaoke stage on the left with a lyrics screen
  box(6, 0.5, 6, M('#3b2d61'), -12, 0.25, -2); solid(-12, -2, 6, 6, 0.5);
  box(6.2, 0.06, 0.2, M('#4ff0ff', { emissive: '#4ff0ff', emissiveIntensity: 1 }), -12, 0.5, 1.05).userData.light = { color: '#4ff0ff', power: 18, range: 10 };
  const lyrTex = canvasTex(512, 256, () => {});
  const lyr = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: lyrTex })); lyr.position.set(-14.85, 2.6, -2); lyr.rotation.y = Math.PI / 2; root.add(lyr);
  box(0.2, 2.6, 4.8, steel, -15, 2.6, -2); solid(-15, -2, 0.3, 4.8, 3.9);
  cyl(0.03, 0.03, 1.5, M('#2b2f36'), -10.6, 1.25, -2, 8); cyl(0.25, 0.25, 0.04, M('#2b2f36'), -10.6, 0.52, -2, 12);
  cyl(0.035, 0.035, 0.12, M('#9aa4ae', { metalness: 0.6 }), -10.6, 2.05, -2, 8);
  spot('sing', -11.3, -2, Math.PI / 2, { y: 0.5, label: 'Sing karaoke' });

  // bar on the right: counter, bottles, stools and a bartender
  box(1.2, 1.15, 9, M('#4a2f22'), 12.6, 0.575, -2); solid(12.6, -2, 1.2, 9, 1.15);
  box(1.4, 0.08, 9.2, M('#d9a04a', { roughness: 0.3 }), 12.6, 1.19, -2);
  box(0.6, 2.6, 9, M('#2b1f19'), 15.6, 1.3, -2); solid(15.6, -2, 0.6, 9, 2.6);
  const bottleCols = ['#5fe08a', '#F2C06B', '#ff7cc0', '#4ff0ff', '#e9784a'];
  for (let k = 0; k < 14; k++) cyl(0.08, 0.1, 0.4, M(bottleCols[k % 5], { roughness: 0.2, transparent: true, opacity: 0.85 }), 15.25, 1.95 + (k % 2) * 0.7, -5.6 + (k >> 1) * 1.05, 10);
  for (const [k, z] of [-5, -2.5, 0, 2.5].entries()) { model('f_stoolBar', 11.3, z, 90, 1.1); spot(k === 3 ? 'eat' : 'drink', 10.7, z, Math.PI / 2, { label: k === 3 ? 'Order fries' : 'Order a mocktail' }); }
  npc('avatar_worker', 14.2, -2, -Math.PI / 2, ['idle', 'interact-right'], 190, { kind: 'bartender', name: 'Marisol', role: 'Bartender · Club Vibe', color: '#ff4fa3' });

  // dancers and a lounge corner
  npc('avatar_female_d', -2.6, 2.4, Math.PI * 0.1, ['emote-yes', 'jump', 'attack-kick-right'], 320, { kind: 'dancer', name: 'Vivi', role: 'Dancer · Club Vibe', color: '#8a6cf0' });
  npc('avatar_male_c', 2.4, -4.4, Math.PI * 0.9, ['jump', 'emote-yes', 'attack-kick-left'], 260, { kind: 'dancer', name: 'Rafa', role: 'Dancer · Club Vibe', color: '#4ff0ff' });
  npc('avatar_female_e', 3.6, 2.0, -Math.PI * 0.2, ['emote-yes', 'emote-no'], 40, { kind: 'dancer', name: 'Lola', role: 'Dancer · Club Vibe', color: '#F2C06B' });
  for (const [x, z, r] of [[-12, 8], [-6, 10.5]]) { model('bench', x, z, 0, 1); solid(x, z, 2.2, 0.8, 0.6); }
  model('f_tableRound', -9, 8.6, 0, 0.8); solid(-9, 8.6, 1.2, 1.2, 0.7);
  for (const [x, z] of [[-16, 11], [16, 11], [-16, -12.5], [16, -12.5]]) model('lamp_floor', x, z, 0, 1.2);

  const live = [ballPivot, ...platters, ...tiles.map(t => t.m)];
  K.freeze(live);

  let beatT = 0, beatN = 0, eqLevels = Array(24).fill(0.3);
  const LYRICS = ['Every island is a project', 'Built by agents through the night', 'Vote it up and watch it rise', 'Vibe Tribe, shining bright'];
  function drawEq() {
    const x = eqTex.cv.getContext('2d'), w = 512, h = 200;
    x.fillStyle = '#0d0b14'; x.fillRect(0, 0, w, h);
    eqLevels = eqLevels.map((v, i) => Math.max(0.12, Math.min(1, v * 0.55 + Math.random() * 0.6 * (1 - Math.abs(i - 12) / 16))));
    eqLevels.forEach((v, i) => { x.fillStyle = FLOOR_COLORS[i % FLOOR_COLORS.length]; const bh = v * (h - 20); x.fillRect(8 + i * 21, h - 10 - bh, 15, bh); });
    eqTex.needsUpdate = true;
  }
  function drawLyrics(n) {
    const x = lyrTex.cv.getContext('2d'), w = 512, h = 256;
    x.fillStyle = '#120f1d'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.font = '700 30px system-ui';
    LYRICS.forEach((l, i) => { x.fillStyle = i === n % LYRICS.length ? '#F2C06B' : '#6b5f8a'; x.fillText(l, w / 2, 62 + i * 52); });
    lyrTex.needsUpdate = true;
  }
  drawEq(); drawLyrics(0);
  function update(dt, t, playerPos) {
    const local = root.worldToLocal(playerPos.clone());
    if (Math.abs(local.x) > 70 || Math.abs(local.z) > 70) return;
    beatT += dt;
    if (beatT > 0.47) {
      beatT = 0; beatN++;
      for (const tl of tiles) tl.m.material.color.set(FLOOR_COLORS[(tl.i * 2 + tl.j + beatN) % FLOOR_COLORS.length]);
      drawEq(); if (beatN % 8 === 0) drawLyrics(beatN / 8);
    }
    ballPivot.rotation.y = t * 0.6; ballPivot.updateMatrix(); ball.updateMatrix(); beams.rotation.y = t * 0.9; beams.updateMatrix();
    for (const p of platters) { p.rotation.y = t * 4; p.updateMatrix(); }
    s.mat.opacity = 0.75 + 0.25 * Math.sin(t * 4) * Math.sin(t * 1.1);
    K.updatePeople(dt);
  }
  return { root, update, spots: K.spots, dock: K.toWorld(0, hd + 14), entrance: K.toWorld(0, hd + 2) };
}
