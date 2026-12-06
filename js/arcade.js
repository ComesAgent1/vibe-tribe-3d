// The Vibe Arcade: a neon hall on the far bank full of machines. Cabinets, pinball and air
// hockey open playable mini-games (js/minigames.js); the claw machine, prize wheel, hoops and
// dance machine hand out small rewards. Off the island grid, reached by shuttle or boat.
import * as THREE from 'three';

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return Object.assign(t, { cv });
};

export function buildArcade(ctx) {
  const { scene, spawn, byId, addBox, tag, L, center, yaw, actions, paint, cache } = ctx;
  const root = new THREE.Group(); root.position.set(center.x, L, center.z); root.rotation.y = yaw; scene.add(root);
  root.updateMatrixWorld(true);
  const toWorld = (x, z, y = 0) => root.localToWorld(new THREE.Vector3(x, y, z));
  const solid = (x, z, w, d, top) => {
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => toWorld(x + a, z + b));
    addBox({ minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)), bottom: 0, top: L + top });
  };
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const neon = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 });
  const shell = M('#2a1f45'), trim = M('#3b2d61');
  const W = 26, D = 18, H = 6, T = 0.35, hw = W / 2, hd = D / 2;
  const box = (w, h, d, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---- forecourt and the hall
  box(40, 0.06, 34, M('#3a3450'), 0, 0.03, 4);
  const hall = new THREE.Group(); root.add(hall);
  const pieces = [];
  const piece = (w, h, d, mat, x, y0, z, isSolid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat); m.position.set(x, y0, z);
    m.castShadow = !mat.transparent; m.receiveShadow = true; m.userData = { bottom: y0, h }; hall.add(m); pieces.push(m);
    if (isSolid && y0 < 1.2) solid(x, z, w, d, y0 + h);
    return m;
  };
  piece(W, H, T, shell, 0, 0, -hd + T / 2); piece(T, H, D, shell, -hw + T / 2, 0, 0); piece(T, H, D, shell, hw - T / 2, 0, 0);
  const glass = new THREE.MeshStandardMaterial({ color: '#b48cff', transparent: true, opacity: 0.28, roughness: 0.05 });
  for (let x = -hw + 1.6; x < hw - 1; x += 3.2) {
    const door = Math.abs(x) < 2.5;
    if (!door) { piece(3.1, H - 1.4, 0.1, glass, x, 0.7, hd - 0.1); piece(3.2, 0.7, 0.3, trim, x, 0, hd - 0.1); }
    piece(0.22, H, 0.3, trim, x - 1.6, 0, hd - 0.1, false);
  }
  piece(W, 0.7, 0.3, trim, 0, H - 0.7, hd - 0.1, false);
  // neon strips along the top of the walls (they pulse)
  const strips = [neon('#ff4fa3'), neon('#4ff0ff'), neon('#F2C06B')];
  // keep the meshes (not the materials): the world swaps materials for toon ones after building
  const stripMeshes = [piece(0.12, 0.12, D - 1, strips[0], -hw + 0.45, H - 0.5, 0, false), piece(0.12, 0.12, D - 1, strips[1], hw - 0.45, H - 0.5, 0, false),
    piece(W - 1, 0.12, 0.12, strips[2], 0, H - 0.5, -hd + 0.45, false), piece(W - 1, 0.12, 0.12, strips[0], 0, 0.15, hd + 0.2, false)];
  // roof with the big neon sign
  const roof = new THREE.Group(); roof.position.y = H; hall.add(roof);
  box(W + 0.6, 0.4, D + 0.6, trim, 0, 0.2, 0, roof);
  const signTex = canvasTex(1024, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ff4fa3'; x.shadowBlur = 40; x.fillStyle = '#ff7cc0'; x.font = '900 150px system-ui'; x.fillText('ARCADE', w / 2, h / 2 + 10);
    x.shadowColor = '#4ff0ff'; x.shadowBlur = 20; x.fillStyle = '#9ff7ff'; x.font = '700 46px system-ui'; x.fillText('★ VIBE ★', w / 2, 36);
  });
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), signMat); sign.position.set(0, 2.6, hd + 0.4); roof.add(sign);
  box(18.5, 0.3, 0.4, trim, 0, 0.55, hd + 0.2, roof);
  const label = tag('Vibe Arcade', 'tag room'); label.position.set(0, 11, 0); root.add(label);

  // ---- inside: checkerboard floor, machines, counter, high-score board
  const floorTex = canvasTex(256, 256, (x, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2b2150' : '#3d2f6e'; x.fillRect(i * 32, j * 32, 32, 32); } });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.8, D - 0.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorTex })); fl.position.y = 0.04; fl.receiveShadow = true; hall.add(fl);
  const machine = (id, x, z, rot, label, action, reach = 1.7) => {
    const o = spawn(id); o.position.set(x, 0, z); o.rotation.y = THREE.MathUtils.degToRad(rot); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); hall.add(o);
    let [w, , d] = byId[id].size_m; if (Math.abs(rot) % 180 === 90) [w, d] = [d, w]; solid(x, z, w * 0.9, d * 0.9, byId[id].size_m[1]);
    const a = THREE.MathUtils.degToRad(rot), front = [Math.sin(a) * reach, Math.cos(a) * reach];
    if (action) actions.push({ pos: toWorld(x + front[0], z + front[1]), radius: 1.8, label, action });
    return o;
  };
  // back wall: four cabinets facing the room
  machine('arcade_machine', -10, -7.9, 0, 'Play VIBE DASH', 'play:dash');
  machine('arcade_machine', -7.6, -7.9, 0, 'Play SNAKE', 'play:snake');
  machine('arcade_machine', -5.2, -7.9, 0, 'Play VIBE DASH', 'play:dash');
  machine('arcade_machine', -2.8, -7.9, 0, 'Play SNAKE', 'play:snake');
  machine('prize_wheel', 4.5, -8.2, 0, 'Spin the prize wheel', 'wheel');
  machine('ticket_machine', 7.2, -8.2, 0, 'Check your high scores', 'scores');
  machine('gambling_machine', 9.4, -8, 0, 'Try the jackpot', 'wheel');
  // left wall: pinball tables (Breakout)
  machine('pinball', -11.9, -3.5, 90, 'Play pinball (BREAKOUT)', 'play:breakout', 1.9);
  machine('pinball', -11.9, -0.5, 90, 'Play pinball (BREAKOUT)', 'play:breakout', 1.9);
  machine('arcade_machine', -12, 2.8, 90, 'Play VIBE DASH', 'play:dash');
  // right wall: claw, hoops, dance
  machine('claw_machine', 11.8, -4.6, -90, 'Try the claw machine', 'claw', 1.9);
  machine('basketball_game', 11.4, -0.6, -90, 'Shoot some hoops', 'hoops', 2.4);
  machine('dance_machine', 11.6, 3.6, -90, 'Dance!', 'dance', 2);
  // middle: air hockey (Pong)
  machine('air_hockey', -5, 2.6, 0, 'Play air hockey (PONG)', 'play:pong', 1.6);
  machine('air_hockey', 4.5, 2.6, 0, 'Play air hockey (PONG)', 'play:pong', 1.6);
  // prize counter by the door
  for (const x of [6.6, 7.5, 8.4]) { const b = spawn('f_kitchenBar'); b.position.set(x, 0, 6.4); b.rotation.y = Math.PI; hall.add(b); }
  solid(7.5, 6.4, 2.8, 0.6, 1);
  const reg = spawn('cash_register'); reg.position.set(7.2, 0.84, 6.35); reg.rotation.y = Math.PI; hall.add(reg);
  const staff = [];
  for (const [id, x, z, r, anim] of [['avatar_worker', 7.8, 5.4, 0, 'idle'], ['visitor_c', -7.6, -6.4, Math.PI, 'interact-right'], ['avatar_male_g', 11.6 - 2.2, -0.6, Math.PI / 2, 'idle']]) {
    const o = spawn(id); o.scale.setScalar(2.5); o.position.set(x, 0.05, z); o.rotation.y = r; hall.add(o); paint?.(o, (x * 47 + 720) % 360, 1.2);
    const mx = new THREE.AnimationMixer(o), clip = THREE.AnimationClip.findByName(cache[id].animations, anim) || THREE.AnimationClip.findByName(cache[id].animations, 'idle');
    mx.clipAction(clip).play(); mx.update(0.01); staff.push({ o, mx });
    o.userData.npc = [{ kind: 'attendant', name: 'Pip', role: 'Prize counter · Vibe Arcade', color: '#ff7cc0' }, { kind: 'gamer', name: 'Juno', role: 'Regular · Vibe Arcade', color: '#4ff0ff' }, { kind: 'attendant', name: 'Ozzy', role: 'Floor staff · Vibe Arcade', color: '#F2C06B' }][staff.length - 1];
  }
  actions.push({ pos: toWorld(7.5, 7.9), radius: 1.8, label: 'Prize counter · trade tickets for prizes', action: 'prizes' });
  // high-score board on the back wall
  const boardTex = canvasTex(512, 256, () => {});
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: boardTex })); board.position.set(1, 3.6, -hd + T + 0.05); hall.add(board);
  function drawScores(scores, tickets) {
    const x = boardTex.cv.getContext('2d'), w = 512, h = 256;
    x.fillStyle = '#0d0b1e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff4fa3'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#4ff0ff'; x.font = '700 34px monospace'; x.fillText('HIGH SCORES', 24, 48);
    x.font = '26px monospace';
    [['VIBE DASH', 'dash'], ['SNAKE', 'snake'], ['BREAKOUT', 'breakout'], ['PONG', 'pong']].forEach(([n, k], i) => { x.fillStyle = i % 2 ? '#F2C06B' : '#f4f1e9'; x.fillText(n.padEnd(11, '.') + String(scores[k] || 0).padStart(5), 24, 96 + i * 34); });
    x.fillStyle = '#ff7cc0'; x.font = '22px monospace'; x.fillText(`tickets: ${tickets || 0}`, 330, 230);
    boardTex.needsUpdate = true;
  }
  drawScores({}, 0);
  // outside: palms (trees), benches, a lit path to the dock
  for (const [x, z] of [[-15, 12], [15, 12], [-17, 4], [17, 4]]) { const t = spawn('tree_small'); t.position.set(x, 0, z); t.scale.setScalar(1.1); root.add(t); solid(x, z, 0.6, 0.6, 3); }
  for (const x of [-7, 7]) { const b = spawn('bench'); b.position.set(x, 0, hd + 4); root.add(b); solid(x, hd + 4, 2, 0.8, 0.6); }

  // freeze static parts; neon, sign and people stay live
  root.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  for (const s of staff) s.o.traverse(o => { o.matrixAutoUpdate = true; });

  let cut = 0;
  function update(dt, t, playerPos) {
    const local = root.worldToLocal(playerPos.clone());
    if (Math.abs(local.x) > 60 || Math.abs(local.z) > 60) return false;
    const inside = Math.abs(local.x) < hw - T && Math.abs(local.z) < hd - T;
    signMat.opacity = 0.75 + 0.25 * Math.sin(t * 5) * Math.sin(t * 1.3);
    stripMeshes.forEach((m, i) => { m.material.emissiveIntensity = 0.7 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2)); });
    for (const s of staff) s.mx.update(dt);
    const target = inside ? 1 : 0;
    if (Math.abs(cut - target) > 0.001) {
      cut += (target - cut) * Math.min(1, dt * 6); if (Math.abs(cut - target) < 0.01) cut = target;
      roof.position.y = H + cut * 30; roof.visible = cut < 0.95; roof.updateMatrix();
      for (const m of pieces) { if (m.userData.bottom >= 1.2) m.visible = cut < 0.5; else m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (1.2 - m.userData.bottom) / m.userData.h), cut); m.updateMatrix(); }
    }
    return inside;
  }
  return { root, update, drawScores, dock: toWorld(0, hd + 14), entrance: toWorld(0, hd + 2) };
}
