// One room = one plot on the grid: a stack of tiles (one per 10 net votes), a building or
// your enterable house at the back, the owner's props in the yard, the shared mainframe,
// and the owner standing next to it. Rooms grow out of the ground when approved.
import * as THREE from 'three';
import { frame, PLOT } from './grid.js';
import { LAND } from './islands.js';
import { specLayout, buildSpecDecor, floorTex, wallTex } from './specroom.js';
import { createBuilding } from './building.js';
import { furnish, wallDecor } from './furnish.js';
import { THEMES, themeFor, archetypeFor } from './themes.js';
import { createHome } from './home.js';
import { paintCharacter } from './avatar.js';
import { FOUNDERS, EXTRA_FLOORS, addFounderLandmark } from './founders.js';

export const TILE_H = 0.5;
export const tilesFor = net => 1 + Math.floor(Math.max(0, net) / 10);
export const STYLES = [
  ['house', 'Your house (you can go inside)'],
  ['house_kk_a', 'Corner shop'], ['house_kk_b', 'Townhouse'], ['house_kk_c', 'Tall studio'], ['house_kk_d', 'Green rowhouse'],
  ['house_kk_e', 'Brick shopfront'], ['house_kk_f', 'Red & gold block'], ['house_kk_g', 'Blue-awning shop'], ['house_kk_h', 'Tower house'],
  ['com_c', 'Glass office'], ['com_e', 'Low office'], ['com_k', 'Wide studio'], ['sky_a', 'Skyscraper'],
  ['sub_a', 'Cottage'], ['sub_f', 'Family house'], ['sub_k', 'Villa'],
];

function signTexture(text, color) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const x = cv.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 512, 128);
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 104, 512, 24);
  x.fillStyle = '#fff'; x.font = '700 56px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 56, 480);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildRoom(ctx, room, opts = {}) {
  const { scene, spawn, byId, cache, addBox, removeBox, tag } = ctx;
  const f = frame(room.cell, opts.dir);
  const root = new THREE.Group(); root.position.copy(f.c).setY(LAND + (opts.base || 0)); root.rotation.y = f.yaw; scene.add(root);
  const stack = new THREE.Group(); root.add(stack);
  const top = new THREE.Group(); root.add(top);
  const colliders = [];      // [object3d, shrink]
  const rockets = [];
  let boxes = [], tiles = 0, home = null, inBuilding = false;
  const yard = new THREE.Color(room.color).lerp(new THREE.Color('#ffffff'), 0.72);
  const side = new THREE.Color(room.color).lerp(new THREE.Color('#3a3f47'), 0.35);
  const topMat = new THREE.MeshStandardMaterial({ color: yard, roughness: 0.9 });
  const sideMat = new THREE.MeshStandardMaterial({ color: side, roughness: 0.8 });
  const sideMat2 = new THREE.MeshStandardMaterial({ color: side.clone().offsetHSL(0, 0, 0.08), roughness: 0.8 });

  // ---- a room from the backend (8 × 8 grid spec) brings its own floor, walls and props
  const spec = room.spec ? specLayout(room.spec) : null;
  const seed = [...(room.id || room.name)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  const isHQ = (spec ? 'hq' : room.style) !== 'house';
  const theme = themeFor(room), TH = THEMES[theme];
  let pulses = [];
  if (isHQ) {   // floor + wall items (the member's, topped up so the walls never look bare)
    const base = room.spec || { floor: { color: TH.floor[0], pattern: TH.floor[1] }, walls: { color: TH.walls[0], style: TH.walls[1] }, wall: [] };
    const decor = { ...base, wall: [...(base.wall || []), ...wallDecor(base.wall, room.color, seed, theme)] };
    const d = buildSpecDecor(decor, top, room.color, { walls: false }); pulses = d.pulses; for (const b of d.blockers) colliders.push([b, 1]);
  }
  const mfAt = spec ? spec.mainframe : [5.2, 3.2];
  const ownerAt = [THREE.MathUtils.clamp(mfAt[0] - 1.5, -6.3, 6.3), THREE.MathUtils.clamp(mfAt[1] + 1.2, -6.3, 6.3)];
  // ---- building (or the enterable house, built later because it needs world coords)
  const style = spec ? 'none' : room.style || 'house_kk_a';
  let buildingFront = -1;
  // ---- every room lives inside its own building (your house uses the furnished home instead)
  let building = null, founder = null;
  const F = FOUNDERS[room.id];
  if (style !== 'house') {
    const innerMat = new THREE.MeshStandardMaterial({ map: wallTex(room.spec?.walls?.color || TH.walls[0], room.spec?.walls?.style || TH.walls[1]) });
    building = createBuilding(top, { size: PLOT, seed, inner: innerMat, sign: signTexture(room.name, room.color), name: room.name, accent: room.color,
      archetype: archetypeFor(room, theme, seed), spawn, lamps: [[-3.5, -3.5], [3.5, -3.5], [-3.5, 1.75], [3.5, 1.75]], extraFloors: F ? EXTRA_FLOORS : 0 });
    for (const c of building.colliders) colliders.push([c, 1]);
    if (F) { founder = addFounderLandmark(top, { height: building.height, size: PLOT, accent: room.color, name: room.name, ...F }); for (const c of founder.colliders) colliders.push([c, 1]); }
  } else {
    const post = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: signTexture(room.name, room.color), side: THREE.DoubleSide }));
    post.position.set(-4.3, 2.2, 5.2); post.rotation.y = 0.5; top.add(post);
  }
  // ---- the member's props, then office furniture in whatever floor is still free
  const own = spec ? spec.props : room.props || [];
  const ownerAt0 = [THREE.MathUtils.clamp(mfAt[0] - 1.5, -6.3, 6.3), THREE.MathUtils.clamp(mfAt[1] + 1.2, -6.3, 6.3)];
  const extra = isHQ && !room.png ? furnish(own, byId, { mainframe: mfAt, owner: ownerAt0, seed, theme }) : { props: [], seats: [] };
  for (const [id, x, z, rot = 0, y = 0, sc = 1] of [...own, ...extra.props]) {
    if (!byId[id]) continue;
    const o = spawn(id); o.position.set(x, y, z); o.rotation.y = THREE.MathUtils.degToRad(rot); o.scale.setScalar(sc); top.add(o);
    if (id === 'rocket') rockets.push(o);
    if (y < 0.3 && !/^(mat|f_rug)/.test(id)) colliders.push([o, byId[id].tags.includes('nature') ? 0.3 : id === 'arch_stone' ? 0 : 0.9]);
  }
  // ---- transparent PNG uploaded by the owner, shown as a standing cut-out
  if (room.png) {
    const img = new Image(); img.src = room.png;
    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = () => { tex.needsUpdate = true; const a = img.width / img.height, S = cut.userData.big ? 3.4 : 3.2; cut.scale.set(Math.min(S, S * a), Math.min(S, S / a), 1); cut.position.y = cut.scale.y / 2 + 0.05; cut.updateMatrix(); };
    const cut = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
    cut.position.set(-3.6, 1.6, 4.6); top.add(cut);
    if (spec) { cut.userData.big = true; cut.position.set(-1, 1.6, -1); }
  }
  // ---- mainframe: same spot in every room, opens the profile
  const mf = spawn('mainframe'); mf.scale.setScalar(1.3); mf.position.set(mfAt[0], 0, mfAt[1]); if (spec) mf.rotation.y = THREE.MathUtils.degToRad(mfAt[2] || 0); top.add(mf); colliders.push([mf, 1]);
  const screens = [];
  mf.traverse(m => { if (m.isMesh) { m.userData.room = room; if (/screen/i.test(m.material.name)) { m.material = m.material.clone(); screens.push(m); } } });
  // ---- owner (your own room has no NPC: you are the owner)
  let npc = null;
  if (!opts.mine) {
    const owner = spawn(room.avatar || 'visitor_a'); owner.scale.setScalar(2.5); owner.position.set(ownerAt[0], 0, ownerAt[1]); top.add(owner);
    paintCharacter(owner, opts.hue ?? 0, 1.15);
    const mixer = new THREE.AnimationMixer(owner), clips = cache[room.avatar || 'visitor_a'].animations;
    const idle = mixer.clipAction(THREE.AnimationClip.findByName(clips, 'idle')); idle.play();
    const wave = mixer.clipAction(THREE.AnimationClip.findByName(clips, 'emote-yes'));
    const t = tag(F ? `★ ${room.owner} <small>· ${F.role}</small>` : `${room.owner} <small>· ${room.name}</small>`); t.position.set(0, 1.0, 0); owner.add(t);
    npc = { obj: owner, mixer, idle, wave, tag: t, waving: false };
    owner.userData.npc = { kind: 'owner', name: room.owner || room.name, role: F ? F.role : `Owner · ${room.name}`, room, founder: !!F, color: room.color };
  }
  // ---- staff working at the desks
  const staff = [];
  const STAFF = ['visitor_b', 'visitor_c', 'avatar_female_d', 'avatar_male_g', 'avatar_female_b', 'avatar_male_a'];
  for (const [i, [x, z, rot]] of extra.seats.slice(0, 2).entries()) {
    const id = STAFF[(seed + i * 3) % STAFF.length];
    if (!cache[id]) continue;
    const w = spawn(id); w.scale.setScalar(2.5); w.position.set(x, 0.05, z); w.rotation.y = THREE.MathUtils.degToRad(rot); top.add(w);
    paintCharacter(w, ((seed + i * 5) % 12) * 30, 1.1);
    const mixer = new THREE.AnimationMixer(w), clips = cache[id].animations;
    (mixer.clipAction(THREE.AnimationClip.findByName(clips, 'sit') || THREE.AnimationClip.findByName(clips, 'idle'))).play();
    staff.push({ obj: w, mixer, acc: 0 });
    w.userData.npc = { kind: 'team', name: ['Ana', 'Leo', 'Mia', 'Kai', 'Noa', 'Sam', 'Iris', 'Teo', 'Lua', 'Max', 'Zoe', 'Eli'][(seed + i * 7) % 12], role: `${room.name} team`, room, color: room.color };
  }
  // ---- lamp posts either side of the door, on the island itself (they don't rise with the tiles)
  for (const x of [-3.6, 3.6]) { const l = spawn('streetlight'); l.position.set(x, 0, 8.3); l.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; root.add(l); colliders.push([l, 0.3]); }
  // ---- labels
  const mapTag = tag((opts.isNew ? '<small>NEW</small> · ' : '') + (F ? '★ ' : '') + room.name + (F ? ' <small>founder</small>' : ''), 'tag room'); mapTag.position.set(0, 12, 0); root.add(mapTag); mapTag.visible = false;
  let draftTag = null;
  if (opts.draft) { draftTag = tag(opts.draft === true ? 'Draft · only you can see this' : opts.draft, 'tag'); draftTag.position.set(0, 7, 2); root.add(draftTag); }

  // ---- tiles: the room rises one tile per 10 net votes (brief p.16)
  function setTiles(n, animate) {
    tiles = n;
    const h = 0.2 + (n - 1) * TILE_H;
    stack.clear();
    for (let k = 0; k < n; k++) {
      const th = k === 0 ? 0.2 : TILE_H, y0 = k === 0 ? 0 : 0.2 + (k - 1) * TILE_H;
      const m = new THREE.Mesh(new THREE.BoxGeometry(PLOT, th, PLOT), [k % 2 ? sideMat2 : sideMat, k % 2 ? sideMat2 : sideMat, topMat, sideMat, k % 2 ? sideMat2 : sideMat, k % 2 ? sideMat2 : sideMat]);
      m.position.y = y0 + th / 2; m.receiveShadow = true; m.castShadow = k > 0; m.userData.roomGround = room; stack.add(m);
      if (animate && k === n - 1 && n > 1) m.userData.pop = 0;
    }
    // steps down to the street when the room is raised
    const steps = Math.ceil(h / 0.42) - 1;
    for (let k = 0; k < steps; k++) {
      const st = h - (k + 1) * (h / (steps + 1));
      const m = new THREE.Mesh(new THREE.BoxGeometry(6, st, 0.5), sideMat2);
      m.position.set(0, st / 2, PLOT / 2 + 0.25 + k * 0.5); m.receiveShadow = true; m.userData.step = true; stack.add(m);
    }
    top.position.y = h; top.updateMatrix();
    for (const m of stack.children) { m.updateMatrix(); m.matrixAutoUpdate = false; }
    rebuildBoxes();
    if (style === 'house') {
      home?.dispose();
      root.updateMatrixWorld(true);
      const c = root.localToWorld(new THREE.Vector3(0, h, -1.5));
      home = createHome(ctx, { center: c, yaw: f.yaw, storeKey: 'vt-home-' + room.id });
    }
  }
  function rebuildBoxes() {
    for (const b of boxes) removeBox(b);
    boxes = [];
    root.updateMatrixWorld(true);
    const add = (o, shrink = 1, keepTop) => {
      const bb = new THREE.Box3().setFromObject(o);
      if (bb.isEmpty() || shrink === 0) return;
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2 * shrink, hz = (bb.max.z - bb.min.z) / 2 * shrink;
      boxes.push(addBox({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, bottom: keepTop ? 0 : bb.min.y, top: bb.max.y }));
    };
    for (const m of stack.children) add(m, 1, true);
    for (const [o, s] of colliders) add(o, s);
    if (room.id === 'vestige') for (const x of [-1.6, 1.6]) {
      const p = root.localToWorld(new THREE.Vector3(x, 0, -2.5));
      boxes.push(addBox({ minX: p.x - .55, maxX: p.x + .55, minZ: p.z - .55, maxZ: p.z + .55, bottom: 0, top: top.position.y + 4 }));
    }
  }

  let grow = opts.grow ? 0 : 1;
  const world = v => root.localToWorld(v.clone().setY(v.y + top.position.y));
  function update(dt, t, playerPos, mapMode, hovered, onScreen = true) {
    if (home) home.group.visible = onScreen;
    if (!onScreen) return home?.update(dt, playerPos);   // off-screen: no animation work at all
    if (building) {   // walk in: roof lifts, walls cut down
      const local = root.worldToLocal(playerPos.clone());
      inBuilding = !mapMode && building.isInside(local) && local.y > top.position.y - 1 && local.y < top.position.y + 3;
      building.update(dt, inBuilding);
    }
    if (founder) { founder.group.visible = !inBuilding; founder.update(t); }
    let moved = false;
    if (grow < 1) { grow = Math.min(1, grow + dt / 1.4); const e = 1 - Math.pow(1 - grow, 3); root.scale.set(1, Math.max(0.01, e), 1); moved = true; }
    const lift = LAND + (opts.base || 0) + (hovered ? 0.8 : 0);
    if (Math.abs(lift - root.position.y) > 0.002) { root.position.y += (lift - root.position.y) * Math.min(1, dt * 10); moved = true; }
    if (moved) root.updateMatrix();
    for (const m of stack.children) if (m.userData.pop !== undefined && m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 2); m.scale.y = m.userData.pop; m.updateMatrix(); }
    for (const s of screens) s.material.emissiveIntensity = 0.5 + 0.35 * Math.sin(t * 2 + s.id);
    for (const m of pulses) m.opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3.2));
    mapTag.visible = mapMode;
    if (npc) {
      const d = npc.obj.getWorldPosition(new THREE.Vector3()).distanceTo(playerPos);
      npc.tag.visible = d < 22 && !mapMode;
      if (d < 5 && !npc.waving) { npc.waving = true; npc.wave.reset().fadeIn(.2).play(); npc.idle.fadeOut(.2); }
      if (d > 7 && npc.waving) { npc.waving = false; npc.idle.reset().fadeIn(.3).play(); npc.wave.fadeOut(.3); }
      npc.acc = (npc.acc || 0) + dt;
      if (d < 25) { npc.mixer.update(npc.acc); npc.acc = 0; }   // only owners near you move
      for (const st of staff) { st.acc += dt; if (d < 25) { st.mixer.update(st.acc); st.acc = 0; } }
    }
    if (!building) for (const o of rockets) { const k = (t % 16) < 10 ? 0 : (t % 16) < 13 ? ((t % 16) - 10) / 3 : 1 - ((t % 16) - 13) / 3; o.position.y = 0.75 + k * k * 40; }
    return home?.update(dt, playerPos);
  }
  function dispose() { for (const b of boxes) removeBox(b); home?.dispose(); root.traverse(o => o.element?.remove()); scene.remove(root); }

  setTiles(tilesFor(opts.net ?? 0), false);
  // freeze everything static; only the owner (animated) and rockets keep per-frame matrices
  root.updateMatrix(); root.matrixAutoUpdate = false; top.matrixAutoUpdate = false; stack.updateMatrix(); stack.matrixAutoUpdate = false;
  for (const o of top.children) if (o !== npc?.obj && o !== founder?.group && !rockets.includes(o) && !staff.some(st => st.obj === o)) o.traverse(c => { c.updateMatrix(); c.matrixAutoUpdate = false; });
  for (const st of staff) st.mixer.update(0.01);   // settle into the sitting pose
  return {
    room, root, frame: f, update, center: f.c, setTiles, dispose, get tiles() { return tiles; }, get home() { return home; },
    mainframePos: () => world(new THREE.Vector3(mfAt[0], 0, mfAt[1])), ownerPos: () => world(new THREE.Vector3(ownerAt[0], 0, ownerAt[1])),
    frontPos: () => root.localToWorld(new THREE.Vector3(0, 0, PLOT / 2 + 2.6)),
    doorPos: () => world(new THREE.Vector3(0, 0, PLOT / 2 + 0.8)), get inBuilding() { return inBuilding; },
  };
}
