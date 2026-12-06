// The server campus on the far bank: a data hall full of racks with blinking lights, a control
// desk, rooftop fans, cooling units, a transformer yard, dishes and a big screen that tells
// visitors how to connect their own agent over MCP. Reached by the shuttle dock at the plaza
// (or by boat). Kept off the island grid so the town can grow freely.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return Object.assign(t, { cv });
};

export function buildServerHQ(ctx) {
  const { scene, spawn, addBox, tag, L, center, yaw, name, actions, paint } = ctx;
  const root = new THREE.Group(); root.position.set(center.x, L, center.z); root.rotation.y = yaw; scene.add(root);
  root.updateMatrixWorld(true);
  const toWorld = (x, z, y = 0) => root.localToWorld(new THREE.Vector3(x, y, z));
  // axis-aligned collision box from a local rectangle (yaw is a multiple of 90° only when snapped; we use world AABB of the corners)
  const solid = (x, z, w, d, top) => {
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => toWorld(x + a, z + b));
    addBox({ minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)), bottom: 0, top: L + top });
  };
  const add = (o, parent = root) => { parent.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  const box = (w, h, d, mat, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(m, parent); };
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
  const clad = M('#2c3039'), clad2 = M('#3a404c'), concrete = M('#c9c4b8'), steel = new THREE.MeshStandardMaterial({ color: '#9aa4ae', metalness: 0.5, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c06b', emissive: '#f2c06b', emissiveIntensity: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: '#9fd3ea', transparent: true, opacity: 0.3, roughness: 0.05 });

  // ---- campus ground: concrete pad, paths, grass verge
  box(64, 0.06, 46, concrete, 0, 0.03, 2);
  const W = 36, D = 22, H = 7, T = 0.35, hw = W / 2, hd = D / 2;

  // ---- the data hall (walls are pieces so they can be cut away when you walk in)
  const hall = new THREE.Group(); root.add(hall);
  const pieces = [];
  const piece = (w, h, d, mat, x, y0, z, solidWall = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat); m.position.set(x, y0, z);
    m.userData = { bottom: y0, h }; add(m, hall); pieces.push(m);
    if (solidWall && y0 < 1.2) solid(x, z, w, d, y0 + h);
    return m;
  };
  piece(W, H, T, clad, 0, 0, -hd + T / 2);                       // back
  piece(T, H, D, clad, -hw + T / 2, 0, 0);                       // left
  piece(T, H, D, clad, hw - T / 2, 0, 0);                        // right
  // front: glass bays with a wide entrance in the middle
  for (let x = -hw + 1.5; x < hw - 1; x += 3) {
    const door = Math.abs(x) < 2.6;
    if (!door) piece(2.9, H - 1.2, 0.1, glass, x, 0.6, hd - 0.1);
    piece(0.22, H, 0.3, clad2, x - 1.5, 0, hd - 0.1, false);
    if (!door) piece(3, 0.6, 0.3, clad2, x, 0, hd - 0.1);
  }
  piece(W, 0.6, 0.3, clad2, 0, H - 0.6, hd - 0.1, false);
  // vertical fins on the side walls
  for (let z = -hd + 2; z < hd; z += 2.5) for (const s of [-1, 1]) piece(0.25, H, 0.5, clad2, s * (hw + 0.1), 0, z, false);
  // roof slab, parapet sign, fans, antenna with beacon
  const roof = new THREE.Group(); roof.position.y = H; hall.add(roof);
  box(W + 0.6, 0.4, D + 0.6, clad2, 0, 0.2, 0, roof);
  const fans = [];
  for (const [x, z] of [[-12, -4], [-4, -4], [4, -4], [12, -4], [-8, 4], [8, 4]]) {
    box(4.2, 1.1, 4.2, steel, x, 0.95, z, roof);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 20, 1, true), clad); ring.position.set(x, 1.55, z); add(ring, roof);
    const blades = new THREE.Group(); blades.position.set(x, 1.55, z); roof.add(blades);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 0.5), clad); b.rotation.y = k * Math.PI / 4; b.rotation.x = 0.3; blades.add(b); }
    fans.push(blades);
  }
  const mast = box(0.3, 26, 0.3, steel, -hw + 3, 13, -hd + 3, roof);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5a4a' })); beacon.position.set(-hw + 3, 26.4, -hd + 3); roof.add(beacon);
  const letters = canvasTex(1024, 160, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f2c06b'; x.font = '900 120px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase(), w / 2, h / 2 + 6, w - 20); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(26, 4), new THREE.MeshBasicMaterial({ map: letters, transparent: true })); sign.position.set(0, 2.6, hd + 0.32); roof.add(sign);
  box(27, 0.3, 0.4, clad, 0, 0.55, hd + 0.2, roof);
  const label = tag(name, 'tag room'); label.position.set(0, 12, 0); root.add(label);

  // ---- inside: dark floor, rows of racks with blinking LEDs, control desk, wall screen
  box(W - 0.8, 0.04, D - 0.8, M('#22262d'), 0, 0.03, 0, hall);
  const rackGeos = [], ledPos = [];
  for (const z of [-7.5, -4.3, -0.5, 2.7]) for (let x = -14; x <= 14; x += 1.4) {
    if (Math.abs(x) < 1) continue;   // centre aisle
    const g = new THREE.BoxGeometry(1.25, 2.5, 1.1).translate(x, 1.25, z); rackGeos.push(g);
    const face = z === -7.5 || z === -0.5 ? 1 : -1;   // racks face each other across the aisles
    for (let k = 0; k < 6; k++) ledPos.push([x - 0.4 + (k % 3) * 0.4, 0.5 + k * 0.33, z + face * 0.56]);
    solid(x, z, 1.25, 1.1, 2.5);
  }
  add(new THREE.Mesh(mergeGeometries(rackGeos), M('#1b1e24')), hall);
  const ledMats = ['#72C6BD', '#7cf08a', '#f2c06b'].map(c => new THREE.MeshBasicMaterial({ color: c }));
  const ledGeo = new THREE.BoxGeometry(0.12, 0.05, 0.02), m4 = new THREE.Matrix4();
  ledMats.forEach((mat, i) => {
    const mine = ledPos.filter((_, k) => k % 3 === i);
    const im = new THREE.InstancedMesh(ledGeo, mat, mine.length); mine.forEach(([x, y, z], k) => im.setMatrixAt(k, m4.makeTranslation(x, y, z))); hall.add(im);
  });
  // cable trays over the aisles
  for (const z of [-5.9, 1.1]) box(30, 0.12, 0.8, steel, 0, 3.4, z, hall);
  // control desk near the entrance
  for (const x of [-5.4, -2.6, 2.6, 5.4]) {   // control desks either side of the centre aisle
    const d = spawn('f_desk'); d.position.set(x, 0, 6.5); add(d, hall);
    for (const dx of [-0.35, 0.35]) { const s = spawn('f_computerScreen'); s.position.set(x + dx, 0.77, 6.35); add(s, hall); }
    const c = spawn('f_chairDesk'); c.position.set(x, 0, 7.5); c.rotation.y = Math.PI; add(c, hall);
    solid(x, 6.5, 1.5, 0.8, 0.8);
  }
  const wallScreen = canvasTex(1024, 384, () => {});
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshBasicMaterial({ map: wallScreen })); ws.position.set(0, 4.3, -hd + T + 0.05); hall.add(ws);
  // staff: two at the desk, one technician by the racks
  const staff = [];
  for (const [id, x, z, r, anim] of [['avatar_male_g', -2.6, 7.4, Math.PI, 'sit'], ['avatar_female_e', 5.4, 7.4, Math.PI, 'sit'], ['avatar_worker', 6, 0.9, -Math.PI / 2, 'interact-right']]) {
    const o = spawn(id); o.scale.setScalar(2.5); o.position.set(x, 0.05, z); o.rotation.y = r; hall.add(o); paint?.(o, (x * 37 + 360) % 360, 1.1);
    const mx = new THREE.AnimationMixer(o), clip = THREE.AnimationClip.findByName(ctx.cache[id].animations, anim) || THREE.AnimationClip.findByName(ctx.cache[id].animations, 'idle');
    mx.clipAction(clip).play(); mx.update(0.01); staff.push({ o, mx });
    o.userData.npc = { kind: 'engineer', name: ['Dev', 'Ada', 'Linus'][staff.length - 1], role: ['Operations · AI HQ', 'Agent support · AI HQ', 'Server technician · AI HQ'][staff.length - 1], color: '#72C6BD' };
  }

  // ---- outside: cooling units, transformer yard, dishes, the big "connect your agent" screen
  for (let k = 0; k < 4; k++) { const x = -hw - 5, z = -8 + k * 5; box(4, 2.2, 3.6, steel, x, 1.1, z); const f = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.15, 16), clad); f.position.set(x, 2.25, z); add(f); solid(x, z, 4, 3.6, 2.2); }
  for (let k = 0; k < 3; k++) { const x = hw + 6, z = -7 + k * 5; box(2.6, 3, 2.2, M('#6f7a86'), x, 1.5, z); box(0.3, 1.2, 0.3, steel, x - 0.8, 3.6, z); box(0.3, 1.2, 0.3, steel, x + 0.8, 3.6, z); solid(x, z, 2.6, 2.2, 3); }
  for (let z = -10; z <= 6; z += 2.2) { const f = spawn('fence_1x3'); f.position.set(hw + 9.5, 0, z); f.rotation.y = Math.PI / 2; f.scale.setScalar(1.2); add(f); }
  for (const [x, z, s] of [[hw + 5, 10, 2.2], [-hw - 6, 12, 1.6]]) { const d = spawn('satellite_dish'); d.position.set(x, 0, z); d.scale.setScalar(s); add(d); solid(x, z, 2.5 * s * 0.6, 2.5 * s * 0.6, 3); }
  const outdoor = canvasTex(1024, 512, () => {});
  const screenGroup = new THREE.Group(); screenGroup.position.set(-11, 0, hd + 8); screenGroup.rotation.y = 0.35; root.add(screenGroup);
  box(0.4, 3, 0.4, steel, -4.2, 1.5, 0, screenGroup); box(0.4, 3, 0.4, steel, 4.2, 1.5, 0, screenGroup);
  box(9.2, 4.8, 0.3, clad, 0, 5.2, -0.05, screenGroup);
  const os = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.4), new THREE.MeshBasicMaterial({ map: outdoor })); os.position.set(0, 5.2, 0.12); screenGroup.add(os);
  solid(-11, hd + 8, 9, 1.5, 7);
  for (const x of [-6, 6]) { const l = spawn('streetlight'); l.position.set(x, 0, hd + 4); add(l); solid(x, hd + 4, 0.4, 0.4, 4); }

  // ---- screens drawn in code (refreshed with live numbers)
  function drawScreens(s) {
    const a = wallScreen.cv.getContext('2d'), w = 1024, h = 384;
    a.fillStyle = '#0f1722'; a.fillRect(0, 0, w, h);
    a.fillStyle = '#72C6BD'; a.font = '700 40px system-ui'; a.fillText(`${name} · fleet status`, 30, 56);
    a.fillStyle = '#d9e2ea'; a.font = '28px system-ui';
    a.fillText(`${s.islands ?? 0} islands built by agents · ${s.online ?? 1} people online`, 30, 106);
    a.strokeStyle = '#7cf08a'; a.lineWidth = 4; a.beginPath();
    for (let i = 0; i <= 40; i++) a.lineTo(30 + i * 24, 300 - (Math.sin(i * 0.7 + (s.seed || 0)) * 0.5 + 0.5) * 140 - i * 1.5);
    a.stroke(); wallScreen.needsUpdate = true;
    const b = outdoor.cv.getContext('2d');
    b.fillStyle = '#10151D'; b.fillRect(0, 0, 1024, 512);
    b.fillStyle = '#f2c06b'; b.font = '700 54px "Patrick Hand", system-ui'; b.fillText('Build your island with an agent', 40, 86);
    b.fillStyle = '#f4f1e9'; b.font = '32px "Patrick Hand", system-ui'; b.fillText('1. Join and pay the $10 listing in My room', 40, 160);
    b.fillText('2. Connect any MCP agent:', 40, 214);
    b.fillStyle = '#72C6BD'; b.font = '28px ui-monospace, monospace';
    b.fillText(`claude mcp add --transport http vibe-tribe`, 60, 266); b.fillText(`  ${s.mcp || location.origin + '/mcp'}`, 60, 306);
    b.fillStyle = '#f4f1e9'; b.font = '32px "Patrick Hand", system-ui'; b.fillText('3. Ask it: "Build my Vibe Tribe room"', 40, 372);
    b.fillText('Or use your API key, or the PDF brief + a transparent PNG.', 40, 426);
    outdoor.needsUpdate = true;
  }
  drawScreens({});

  actions.push({ pos: toWorld(0, 7.6), radius: 3, label: `${name} control desk`, action: 'hq-desk' });
  actions.push({ pos: toWorld(-11, hd + 9.6), radius: 4.5, label: 'How to connect your agent', action: 'hq-screen' });

  // freeze everything static; fans, beacon and staff keep moving
  root.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  for (const f of fans) f.matrixAutoUpdate = true;
  for (const s of staff) s.o.traverse(o => { o.matrixAutoUpdate = true; });

  let cut = 0;
  function update(dt, t, playerPos) {
    const local = root.worldToLocal(playerPos.clone());
    const inside = Math.abs(local.x) < hw - T && Math.abs(local.z) < hd - T;
    const near = Math.abs(local.x) < 60 && Math.abs(local.z) < 60;
    if (!near) return false;
    for (const f of fans) f.rotation.y += dt * 4;
    beacon.visible = Math.sin(t * 3) > 0;
    ledMats[0].color.setHSL(0.47, 0.45, 0.5 + 0.2 * Math.sin(t * 7));
    ledMats[1].color.setHSL(0.33, 0.8, Math.sin(t * 11) > 0.2 ? 0.7 : 0.25);
    for (const s of staff) s.mx.update(dt);
    const target = inside ? 1 : 0;
    if (Math.abs(cut - target) > 0.001) {
      cut += (target - cut) * Math.min(1, dt * 6); if (Math.abs(cut - target) < 0.01) cut = target;
      roof.position.y = H + cut * 40; roof.visible = cut < 0.95; roof.updateMatrix();
      for (const m of pieces) { m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (1.2 - m.userData.bottom) / m.userData.h), cut); if (m.userData.bottom >= 1.2) m.visible = cut < 0.5; m.updateMatrix(); }
    }
    return inside;
  }
  return { root, update, drawScreens, dock: toWorld(0, hd + 18), entrance: toWorld(0, hd + 2) };
}
