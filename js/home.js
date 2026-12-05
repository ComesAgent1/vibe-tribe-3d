// Your own house: walls with windows, a door that swings open, a roof that lifts off when
// you walk in, Kenney furniture you can rearrange (B inside), wall paint and a bed that
// toggles night.
import * as THREE from 'three';

const W = 12, D = 10, H = 3, T = 0.25, PART_Z = -1.6;
const PAINTS = ['#f3e3c3', '#cfe6f7', '#f6d0c4', '#d9eccc', '#e6dcf5', '#fbe7a1', '#ffffff', '#c9cfd6'];
export const FURNITURE = [
  ['f_loungeSofa', 'Sofa'], ['f_loungeChair', 'Armchair'], ['f_tableCoffee', 'Coffee table'], ['f_cabinetTelevision', 'TV cabinet'],
  ['f_televisionModern', 'TV'], ['f_bedDouble', 'Double bed'], ['f_bedSingle', 'Single bed'], ['f_sideTable', 'Dresser'],
  ['f_desk', 'Desk'], ['f_chairDesk', 'Desk chair'], ['f_computerScreen', 'Monitor'], ['f_bookcaseOpen', 'Bookcase'],
  ['f_kitchenFridge', 'Fridge'], ['f_kitchenStove', 'Stove'], ['f_kitchenSink', 'Sink'], ['f_kitchenCabinet', 'Counter'],
  ['f_tableRound', 'Dining table'], ['f_chair', 'Chair'], ['f_lampRoundFloor', 'Floor lamp'], ['f_pottedPlant', 'Plant'],
  ['f_rugRound', 'Round rug'], ['f_rugRectangle', 'Rug'], ['f_speaker', 'Speaker'], ['f_radio', 'Radio'],
  ['f_bathtub', 'Bathtub'], ['f_toilet', 'Toilet'], ['f_bathroomSink', 'Basin'], ['f_coatRackStanding', 'Coat rack'], ['f_cardboardBoxClosed', 'Box'],
];
const DEFAULT = [
  ['f_rugRectangle', -3, 1.8, 0], ['f_loungeSofa', -3, 3.7, 180], ['f_tableCoffee', -3, 1.9, 0],
  ['f_cabinetTelevision', -3, -1.15, 0], ['f_televisionModern', -3, -1.2, 0, 0.62], ['f_lampRoundFloor', -5.5, 4.4, 0],
  ['f_pottedPlant', -5.5, -1.1, 0], ['f_bookcaseOpen', -5.5, 1.6, 90],
  ['f_kitchenFridge', 5.4, -0.9, -90], ['f_kitchenStove', 5.4, 0.1, -90], ['f_kitchenSink', 5.4, 1.0, -90], ['f_kitchenCabinet', 5.4, 1.9, -90],
  ['f_tableRound', 3, 2.7, 0], ['f_chair', 3, 1.7, 0], ['f_chair', 3, 3.7, 180],
  ['f_bedDouble', -3.5, -3.75, 0], ['f_rugRound', -3.5, -2.3, 0], ['f_sideTable', -0.9, -4.6, 0],
  ['f_desk', 3.6, -4.45, 0], ['f_computerScreen', 3.6, -4.6, 0, 0.77], ['f_chairDesk', 3.6, -3.4, 180], ['f_pottedPlant', 5.5, -2.2, 0],
];

// place = { center: Vector3 (floor level), yaw: door direction, storeKey }
export function createHome(ctx, place) {
  const { scene, spawn, removeBox, store, tag, toast } = ctx;
  const myBoxes = [];
  const addBox = b => { myBoxes.push(ctx.addBox(b)); return b; };
  const center = place.center.clone();
  const group = new THREE.Group(); group.position.copy(center); group.rotation.y = place.yaw; scene.add(group);
  group.updateMatrixWorld(true);   // world boxes below are computed from this transform
  const toWorld = (x, z) => group.localToWorld(new THREE.Vector3(x, 0, z));
  const STORE = place.storeKey || 'vt-home-v1';

  const saved = store.get(STORE, null);
  const state = { paint: saved?.paint ?? 0, items: saved?.items ?? DEFAULT.map(([id, x, z, r, y = 0]) => ({ id, x, z, r, y })) };
  const save = () => store.set(STORE, state);

  // floor + yard path
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), new THREE.MeshStandardMaterial({ color: '#c79c6e', roughness: 0.8 }));
  floor.position.y = 0.06; floor.receiveShadow = true; floor.userData.homeFloor = true; group.add(floor);
  const fb = new THREE.Box3().setFromObject(floor);
  addBox({ minX: fb.min.x, maxX: fb.max.x, minZ: fb.min.z, maxZ: fb.max.z, bottom: 0, top: fb.max.y });
  const path = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 2.6), new THREE.MeshStandardMaterial({ color: '#b9ad99' }));
  path.position.set(0, 0.03, D / 2 + 1.3); group.add(path);

  // walls with openings (doors/windows); pieces are bottom-anchored so we can cut them away
  const wallMat = new THREE.MeshStandardMaterial({ color: PAINTS[state.paint], roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.35, roughness: 0.1 });
  const pieces = [];
  function piece(cx, cz, lx, lz, bottom, top, mat = wallMat, solid = true) {
    const h = top - bottom; if (h <= 0.01 || lx <= 0.01 || lz <= 0.01) return;
    const g = new THREE.BoxGeometry(lx, h, lz).translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat); m.position.set(cx, 0.12 + bottom, cz); m.castShadow = m.receiveShadow = true;
    m.userData = { bottom, h }; group.add(m); pieces.push(m);
    if (solid && bottom < 1.2) { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m);
      addBox({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, bottom: 0, top: b.max.y }); }
  }
  function wall(axis, fixed, from, to, openings) {
    let t = from;
    const seg = (a, b, bottom, top, mat, solid) => axis === 'x'
      ? piece((a + b) / 2, fixed, b - a, T, bottom, top, mat, solid)
      : piece(fixed, (a + b) / 2, T, b - a, bottom, top, mat, solid);
    for (const o of [...openings].sort((p, q) => p[0] - q[0])) {
      seg(t, o[0], 0, H); seg(o[0], o[1], 0, o[2]); seg(o[0], o[1], o[3], H);
      if (o[2] > 0) seg(o[0], o[1], o[2], o[3], glassMat, false);
      t = o[1];
    }
    seg(t, to, 0, H);
  }
  wall('x', D / 2, -W / 2, W / 2, [[-4.2, -2.4, 1, 2.1], [-0.8, 0.8, 0, 2.3], [2.4, 4.2, 1, 2.1]]);
  wall('x', -D / 2, -W / 2, W / 2, [[-4, -2.2, 1, 2.1], [2.2, 4, 1, 2.1]]);
  wall('z', -W / 2 + T / 2, -D / 2 + T / 2, D / 2 - T / 2, [[0.4, 2.2, 1, 2.1]]);
  wall('z', W / 2 - T / 2, -D / 2 + T / 2, D / 2 - T / 2, [[-3.6, -2.2, 1, 2.1]]);
  wall('x', PART_Z, -W / 2 + T, W / 2 - T, [[2.2, 3.4, 0, 2.3]]);

  // gable roof
  const roof = new THREE.Group(); roof.position.y = 0.12 + H; group.add(roof);
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c8553d', roughness: 0.85 });
  const rise = 2.2, half = D / 2 + 0.6, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 0.18, slope), roofMat);
    r.position.set(0, rise / 2, s * half / 2); r.rotation.x = s * ang; r.castShadow = true; roof.add(r);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallMat); g.rotation.y = Math.PI / 2; g.position.x = s * (W / 2 - 0.01); g.material.side = THREE.DoubleSide; roof.add(g); }
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), new THREE.MeshStandardMaterial({ color: '#8d6e63' }));
  chimney.position.set(3.5, rise * 0.7, -1.4); chimney.castShadow = true; roof.add(chimney);

  // door on a hinge
  const hinge = new THREE.Group(); hinge.position.set(-0.8, 0.12, D / 2); group.add(hinge);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, 0.08).translate(0.8, 1.15, 0), new THREE.MeshStandardMaterial({ color: '#6d4c41' }));
  door.castShadow = true; hinge.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshStandardMaterial({ color: '#f2c06b', metalness: 0.6 }));
  knob.position.set(1.4, 1.1, 0.07); hinge.add(knob);
  const lamp = new THREE.PointLight('#ffd9a0', 22, 16, 1.6); lamp.position.set(0, 2.6, 0.5); group.add(lamp);
  const sign = tag('Your home'); sign.position.set(0, H + 0.4, D / 2 + 0.3); group.add(sign);
  // mailbox
  const mb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.6), new THREE.MeshStandardMaterial({ color: '#3f7fd6' }));
  mb.position.set(1.6, 1.05, D / 2 + 2.4); group.add(mb);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: '#6d4c41' }));
  post.position.set(1.6, 0.45, D / 2 + 2.4); group.add(post);

  // ---------------------------------------------------------------- furniture
  const placed = [];
  function spawnItem(it) {
    const o = spawn(it.id); o.position.set(it.x, 0.12 + (it.y || 0), it.z); o.rotation.y = THREE.MathUtils.degToRad(it.r); group.add(o);
    o.traverse(m => { if (m.isMesh) m.userData.furniture = it; });
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o);
    let box = null;
    if (!it.y && b.max.y - b.min.y > 0.1) {
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hx = (b.max.x - b.min.x) * 0.42, hz = (b.max.z - b.min.z) * 0.42;
      box = addBox({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, bottom: 0, top: b.max.y });
    }
    placed.push({ it, o, box });
  }
  state.items.forEach(spawnItem);

  // ---------------------------------------------------------------- edit UI
  let editing = false, sel = 0, rot = 0, ghost = null;
  document.getElementById('homebar')?.remove();
  const bar = document.createElement('div');
  bar.id = 'homebar';
  bar.innerHTML = `<div class="row" id="hbItems"></div><div class="row"><span>Walls</span><span id="hbPaint"></span><button id="hbRot">Rotate <kbd>R</kbd></button><button id="hbReset">Reset</button></div>`;
  Object.assign(bar.style, { position: 'fixed', left: '50%', bottom: '14px', transform: 'translateX(-50%)', display: 'none', maxWidth: 'min(96vw, 760px)',
    background: 'rgba(16,21,29,.92)', border: '1px solid rgba(244,241,233,.16)', borderRadius: '10px', padding: '8px', gap: '6px', flexDirection: 'column' });
  document.body.appendChild(bar);
  const style = document.createElement('style');
  style.textContent = `#homebar .row{display:flex;gap:5px;flex-wrap:wrap;align-items:center;justify-content:center}
    #homebar .row button{padding:5px 8px;font-size:12px} #homebar .row button.on{border-color:#F2C06B;color:#F2C06B}
    #homebar .row span{color:#b8c0c9;font-size:12px} #homebar i{display:inline-block;width:22px;height:22px;border-radius:5px;margin:0 2px;cursor:pointer;border:2px solid transparent;vertical-align:middle}
    #homebar i.on{border-color:#fff}`;
  document.head.appendChild(style);
  const itemsRow = bar.querySelector('#hbItems');
  FURNITURE.forEach(([id, name], i) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => select(i); itemsRow.appendChild(b); });
  const paintRow = bar.querySelector('#hbPaint');
  PAINTS.forEach((c, i) => { const s = document.createElement('i'); s.style.background = c; s.onclick = () => paint(i); paintRow.appendChild(s); });
  bar.querySelector('#hbRot').onclick = () => rotate();
  bar.querySelector('#hbReset').onclick = () => { state.items = DEFAULT.map(([id, x, z, r, y = 0]) => ({ id, x, z, r, y })); rebuild(); save(); };
  function paint(i) { state.paint = i; wallMat.color.set(PAINTS[i]); [...paintRow.children].forEach((s, j) => s.classList.toggle('on', i === j)); save(); }
  paint(state.paint);
  function select(i) {
    sel = i; [...itemsRow.children].forEach((b, j) => b.classList.toggle('on', i === j));
    if (ghost) group.remove(ghost);
    ghost = spawn(FURNITURE[i][0]);
    ghost.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.5; m.castShadow = false; m.raycast = () => {}; } });
    ghost.visible = false; ghost.rotation.y = THREE.MathUtils.degToRad(rot); group.add(ghost);
  }
  function rotate() { rot = (rot + 90) % 360; if (ghost) ghost.rotation.y = THREE.MathUtils.degToRad(rot); }
  function rebuild() { for (const p of placed) { group.remove(p.o); if (p.box) removeBox(p.box); } placed.length = 0; state.items.forEach(spawnItem); }
  function setEditing(on) {
    editing = on; bar.style.display = on ? 'flex' : 'none';
    if (on && !ghost) select(sel);
    if (ghost) ghost.visible = false;
    if (on) toast('Click the floor to place furniture, right-click to remove it. R rotates.');
  }
  const ray = new THREE.Raycaster(), local = new THREE.Vector3();
  function floorPoint(raycaster) {
    const hit = raycaster.intersectObject(floor)[0]; if (!hit) return null;
    local.copy(hit.point); group.worldToLocal(local);
    const snap = v => Math.round(v * 4) / 4;
    return { x: THREE.MathUtils.clamp(snap(local.x), -W / 2 + 0.6, W / 2 - 0.6), z: THREE.MathUtils.clamp(snap(local.z), -D / 2 + 0.6, D / 2 - 0.6) };
  }
  function hover(raycaster) { if (!editing || !ghost) return; const p = floorPoint(raycaster); ghost.visible = !!p; if (p) ghost.position.set(p.x, 0.12, p.z); }
  function click(raycaster, erase) {
    if (erase) {
      const hit = raycaster.intersectObjects(placed.map(p => p.o), true)[0];
      const it = hit?.object.userData.furniture; if (!it) return;
      state.items = state.items.filter(x => x !== it); rebuild(); save(); return;
    }
    const p = floorPoint(raycaster); if (!p) return;
    const it = { id: FURNITURE[sel][0], x: p.x, z: p.z, r: rot, y: 0 };
    state.items.push(it); spawnItem(it); save();
  }

  // ---------------------------------------------------------------- per frame
  const wb = new THREE.Box3().setFromObject(floor);
  function inside(p) { return p.x > wb.min.x + 0.1 && p.x < wb.max.x - 0.1 && p.z > wb.min.z + 0.1 && p.z < wb.max.z - 0.1; }
  const doorWorld = toWorld(0, D / 2);
  let cut = 0;
  function update(dt, playerPos) {
    const isIn = inside(playerPos);
    cut = THREE.MathUtils.lerp(cut, isIn ? 1 : 0, Math.min(1, dt * 6));
    roof.position.y = 0.12 + H + cut * 14; roof.visible = cut < 0.95;
    for (const m of pieces) {
      const keep = 1.1;   // cut-away height while inside, Sims style
      if (m.userData.bottom >= keep) m.visible = cut < 0.5;
      else m.scale.y = THREE.MathUtils.lerp(1, Math.min(1, (keep - m.userData.bottom) / m.userData.h), cut);
    }
    sign.element.style.display = isIn ? 'none' : '';
    const near = Math.hypot(playerPos.x - doorWorld.x, playerPos.z - doorWorld.z) < 3.2;
    hinge.rotation.y = THREE.MathUtils.lerp(hinge.rotation.y, near ? -1.45 : 0, Math.min(1, dt * 6));
    return isIn;
  }

  const deskWorld = () => { const d = state.items.find(i => i.id === 'f_desk'); return d ? toWorld(d.x, d.z + 0.9) : toWorld(3.6, -3.4); };
  const bedWorld = () => { const b = state.items.find(i => i.id.startsWith('f_bed')); return b ? toWorld(b.x, b.z + 1.6) : null; };
  function dispose() {
    setEditing(false); group.traverse(o => o.element?.remove()); scene.remove(group); bar.remove();
    for (const b of myBoxes) removeBox(b);
    for (const p of placed) if (p.box) removeBox(p.box);
  }
  const front = toWorld(0, D / 2 + 3);
  return {
    update, inside, setEditing, hover, click, rotate, dispose, get editing() { return editing; },
    spawn: front, spawnYaw: place.yaw, deskWorld, bedWorld, center, group, setPaint: paint,
  };
}
