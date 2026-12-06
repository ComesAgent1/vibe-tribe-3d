// Life in Vibe Tribe, role-play style: four needs that drift down over time (energy, food,
// hygiene, fun), four skills that level up with practice (fitness, music, dance, cleaning) and
// activities you do at spots around the world: lift weights, box, run, jumping jacks, sing
// karaoke, DJ, dance, shower, soak in the hot tub, sweep, pick up litter, eat, drink, nap.
// An activity takes over your character for a few seconds (animation, held prop, particles,
// music), raises or lowers needs, trains a skill, and ends on its own or when you move.
import * as THREE from 'three';
import { CATCHES } from './backpack.js';

export const NEEDS = [['energy', 'Energy', '#F2C06B'], ['hunger', 'Food', '#e9784a'], ['hygiene', 'Hygiene', '#5bb8e8'], ['fun', 'Fun', '#ff7cc0']];
export const SKILLS = { fitness: 'Fitness', music: 'Music', dance: 'Dance', cleaning: 'Cleaning', fishing: 'Fishing' };
const DECAY = { energy: 0.02, hunger: 0.025, hygiene: 0.018, fun: 0.022 };   // per second
const HINTS = { energy: 'You are tired. Nap on a bench or soak in the hot tub at Vibe Gym.', hunger: 'You are hungry. Eat at the Tribe Center café or the Club Vibe bar.',
  hygiene: 'You could use a shower. There are showers at Vibe Gym & Spa.', fun: 'You are bored. Dance, sing or DJ at Club Vibe, or play at the arcade.' };

// needs: change per second while doing it
export const KINDS = {
  lift:   { verb: 'Lifting weights', dur: 7, anims: ['holding-both', 'idle'], cycle: 0.9, prop: 'dumbbell', needs: { energy: -1.2, fun: 0.6, hygiene: -0.8 }, skill: 'fitness', fx: 'sweat', beat: 'thud', quest: 'workout' },
  box:    { verb: 'Boxing', dur: 6, anims: ['attack-melee-right', 'attack-melee-left', 'attack-kick-right'], cycle: 0.55, needs: { energy: -1.5, fun: 1, hygiene: -1 }, skill: 'fitness', fx: 'sweat', beat: 'punch', quest: 'workout' },
  run:    { verb: 'Running', dur: 8, anims: ['sprint'], needs: { energy: -1.4, fun: 0.5, hygiene: -1 }, skill: 'fitness', fx: 'sweat', quest: 'workout' },
  jacks:  { verb: 'Jumping jacks', dur: 6, anims: ['jump'], cycle: 0.7, needs: { energy: -1.3, fun: 0.8, hygiene: -0.8 }, skill: 'fitness', fx: 'sweat', quest: 'workout' },
  sing:   { verb: 'Singing', dur: 10, anims: ['holding-right', 'emote-yes'], cycle: 1.6, prop: 'mic', needs: { fun: 2.5, energy: -0.4 }, skill: 'music', fx: 'notes', music: 'sing', quest: 'perform' },
  dj:     { verb: 'DJing', dur: 12, anims: ['interact-right', 'interact-left'], cycle: 0.47, needs: { fun: 2.5, energy: -0.4 }, skill: 'music', fx: 'notes', music: 'dj', quest: 'perform' },
  dance:  { verb: 'Dancing', dur: 10, anims: ['emote-yes', 'attack-kick-left', 'jump', 'attack-kick-right', 'emote-no'], cycle: 0.7, spin: true, needs: { fun: 3, energy: -0.8, hygiene: -0.5 }, skill: 'dance', fx: 'sparkle', music: 'dance', quest: 'dance' },
  shower: { verb: 'Showering', dur: 7, anims: ['idle', 'emote-yes'], cycle: 1.4, needs: { hygiene: 14, fun: 0.3 }, fx: 'water', quest: 'shower' },
  tub:    { verb: 'Relaxing in the hot tub', dur: 9, anims: ['sit'], needs: { hygiene: 5, energy: 4, fun: 2 }, fx: 'bubbles', sink: 0.55 },
  sweep:  { verb: 'Sweeping', dur: 6, anims: ['holding-both'], prop: 'broom', sway: true, needs: { energy: -0.5, fun: 0.4 }, skill: 'cleaning', fx: 'dust', quest: 'clean' },
  pickup: { verb: 'Picking up litter', dur: 1.4, anims: ['pick-up'], needs: { fun: 0.5 }, skill: 'cleaning', quest: 'clean', coin: 1 },
  eat:    { verb: 'Eating', dur: 6, anims: ['holding-right'], prop: 'burger', needs: { hunger: 14, fun: 1 }, fx: 'crumbs' },
  drink:  { verb: 'Sipping a mocktail', dur: 5, anims: ['holding-right'], prop: 'glass', needs: { hunger: 4, fun: 3 } },
  fish:   { verb: 'Fishing', dur: 1e9, anims: ['holding-both'], prop: 'rod', needs: { fun: 0.6, energy: -0.1 }, skill: 'fishing', custom: 'fish' },
  checkin: { verb: 'Checking in', dur: 3, anims: ['interact-right'], needs: { fun: 0.8 }, item: ['boarding-pass'] },
  watch:  { verb: 'Watching the planes', dur: 10, anims: ['sit'], needs: { fun: 1.6, energy: 1.5 }, quest: 'planes' },
  shop:   { verb: 'Browsing the shop', dur: 3, anims: ['interact-left'], needs: { fun: 1.5 }, item: ['toy-plane', 'postcard'] },
  nap:    { verb: 'Napping', dur: 10, anims: ['sit'], needs: { energy: 9 }, fx: 'zzz' },
  campfire: { verb: 'Roasting marshmallows', dur: 9, anims: ['sit'], needs: { hunger: 6, fun: 2.4, energy: 1 } },
  volley: { verb: 'Playing beach volleyball', dur: 9, anims: ['jump', 'attack-melee-right', 'idle'], cycle: 0.8, needs: { energy: -1.2, fun: 2.8, hygiene: -0.6 }, skill: 'fitness', fx: 'sweat' },
  view:   { verb: 'Taking in the view', dur: 8, anims: ['idle'], needs: { fun: 1.8, energy: 1.2 } },
};
const levelOf = xp => Math.floor(Math.sqrt(xp / 20)) + 1;
const xpFor = lv => (lv - 1) * (lv - 1) * 20;
const HAND = new THREE.Vector3(-0.235, -0.01, 0.06);

// tiny canvas sprites for the particles
function spriteTex(draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const FX = {};
function fxTex(kind) {
  if (FX[kind]) return FX[kind];
  const t = {
    notes: x => { x.fillStyle = '#ffffff'; x.strokeStyle = '#10151D'; x.lineWidth = 4; x.font = '900 46px serif'; x.textAlign = 'center'; x.strokeText('♪', 32, 48); x.fillText('♪', 32, 48); },
    water: x => { x.fillStyle = '#bfe9ff'; x.beginPath(); x.ellipse(32, 32, 5, 14, 0, 0, 7); x.fill(); },
    sweat: x => { x.fillStyle = '#9fdcff'; x.beginPath(); x.moveTo(32, 10); x.quadraticCurveTo(50, 40, 32, 52); x.quadraticCurveTo(14, 40, 32, 10); x.fill(); },
    sparkle: x => { x.fillStyle = '#ffe7a3'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 8 : 26; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); },
    dust: x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 28); g.addColorStop(0, 'rgba(214,200,170,.9)'); g.addColorStop(1, 'rgba(214,200,170,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
    bubbles: x => { x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 16, 0, 7); x.stroke(); },
    crumbs: x => { x.fillStyle = '#d8a35a'; x.fillRect(22, 22, 20, 20); },
    zzz: x => { x.fillStyle = '#ffffff'; x.strokeStyle = '#10151D'; x.lineWidth = 4; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.strokeText('z', 32, 46); x.fillText('z', 32, 46); },
  }[kind];
  FX[kind] = spriteTex(t);
  return FX[kind];
}

export function createActivities({ scene, store, sfx, toast, game, backpack, spawn, toonify, groundAt, blocked }) {
  const KEY = 'vt-life';
  const save = Object.assign({ needs: { energy: 80, hunger: 70, hygiene: 75, fun: 65 }, skills: { fitness: 0, music: 0, dance: 0, cleaning: 0, fishing: 0 }, done: 0, catches: 0 }, store.get(KEY, {}));
  save.skills.fishing ??= 0;
  let saveT = 0, hintT = {};
  const persist = () => store.set(KEY, save);
  const clamp = v => Math.max(0, Math.min(100, v));
  const spots = [];   // { kind, pos, face, label, radius, anchor? }
  const addSpots = list => { for (const s of list) spots.push({ radius: 1.6, ...s, label: s.label || KINDS[s.kind].verb }); };

  // ---- the HUD card under your level: four small bars
  const card = document.createElement('div'); card.className = 'card'; card.id = 'needs';
  card.innerHTML = NEEDS.map(([k, n, c]) => `<div class="nd"><span>${n}</span><b><i id="nd-${k}" style="background:${c}"></i></b></div>`).join('');
  const css = document.createElement('style');
  css.textContent = `#needs { display:grid; grid-template-columns:1fr 1fr; gap:6px 12px; font:600 11.5px system-ui; }
    #needs .nd span { display:block; opacity:.85; margin-bottom:3px; } #needs .nd b { display:block; height:5px; border-radius:3px; background:rgba(255,255,255,.18); overflow:hidden; }
    #needs .nd i { display:block; height:100%; border-radius:3px; transition:width .5s; }
    #actbar { position:fixed; left:50%; bottom:96px; transform:translateX(-50%); display:none; align-items:center; gap:10px; padding:8px 14px 8px 8px; border-radius:16px; z-index:4;
      background:rgba(20,30,42,.42); backdrop-filter:blur(16px) saturate(1.7); -webkit-backdrop-filter:blur(16px) saturate(1.7); color:#fff; font:500 14px system-ui; box-shadow:0 10px 30px rgba(6,12,20,.26), inset 0 1px 0 rgba(255,255,255,.4); }
    #actbar.on { display:flex; } #actbar svg { width:30px; height:30px; } #actbar small { opacity:.75; margin-left:4px; }`;
  document.head.appendChild(css);
  const mountHud = () => { const g = document.getElementById('game'); if (g && !card.parentNode) g.appendChild(card); };
  mountHud();
  const bar = document.createElement('div'); bar.id = 'actbar';
  bar.innerHTML = `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="4"/><circle id="actRing" cx="18" cy="18" r="15" fill="none" stroke="#72C6BD" stroke-width="4" stroke-linecap="round" transform="rotate(-90 18 18)" stroke-dasharray="94.25" stroke-dashoffset="94.25"/></svg><span id="actTxt"></span><small>move to stop</small>`;
  document.body.appendChild(bar);
  function drawHud() { for (const [k] of NEEDS) { const el = document.getElementById('nd-' + k); if (el) el.style.width = Math.round(save.needs[k]) + '%'; } }
  drawHud();

  // ---- props held in the right hand
  function makeProp(kind) {
    const g = new THREE.Group();
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
    const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    if (kind === 'mic') { mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.16, 10), M('#20242b'), 0, 0.02, 0); mesh(new THREE.SphereGeometry(0.04, 12, 10), M('#9aa4ae', { metalness: 0.6 }), 0, 0.12, 0); }
    if (kind === 'broom') { const s = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 8), M('#b07a44'), 0, -0.2, 0); s.rotation.z = 0.5; const b = mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), M('#e2c27a'), 0.24, -0.6, 0); b.rotation.z = 0.5; }
    if (kind === 'burger') { mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), M('#d9a04a'), 0, 0.03, 0); mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 14), M('#6b3b22'), 0, 0.0, 0); mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 14), M('#5fbf5a'), 0, -0.018, 0); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14), M('#d9a04a'), 0, -0.04, 0); }
    if (kind === 'glass') { mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.13, 12), M('#9fe7ff', { transparent: true, opacity: 0.6 }), 0, 0, 0); mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.06, 12), M('#ff7cc0'), 0, -0.02, 0); const st = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6), M('#ffffff'), 0.02, 0.07, 0); st.rotation.z = 0.3; }
    if (kind === 'rod') {
      const rod = mesh(new THREE.CylinderGeometry(0.008, 0.016, 1.7, 8), M('#5b3a22'), 0, 0.75, 0.25); rod.rotation.x = 0.55;
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), M('#c9d1d9', { metalness: 0.7 }), 0.03, 0.05, 0.05).rotation.z = Math.PI / 2;
      g.userData.tip = new THREE.Vector3(0, 0.75 + 0.85 * Math.cos(0.55), 0.25 + 0.85 * Math.sin(0.55));
    }
    if (kind === 'dumbbell') { const o = spawn('dumbbell'); o.scale.setScalar(0.7); o.rotation.z = Math.PI / 2; g.add(o); }
    toonify?.(g);
    return g;
  }

  // ---- particles
  const parts = [];
  function emit(kind, at, n = 1, spread = 0.3) {
    for (let i = 0; i < n; i++) {
      if (parts.length > 70) { const old = parts.shift(); scene.remove(old.s); }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex(kind), transparent: true, depthWrite: false }));
      const big = kind === 'notes' || kind === 'zzz';
      s.scale.setScalar(big ? 0.45 : kind === 'dust' ? 0.6 : 0.18);
      s.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread * 0.5, (Math.random() - 0.5) * spread));
      const v = kind === 'water' ? new THREE.Vector3(0, -3.2, 0) : kind === 'sweat' ? new THREE.Vector3((Math.random() - 0.5), 1.2, (Math.random() - 0.5)) : kind === 'crumbs' ? new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.4, (Math.random() - 0.5) * 0.6)
        : new THREE.Vector3((Math.random() - 0.5) * 0.5, big ? 0.9 : 0.6, (Math.random() - 0.5) * 0.5);
      const life = kind === 'water' ? 0.55 : big ? 1.6 : 0.9;
      scene.add(s); parts.push({ s, v, life, t: 0, g: kind === 'sweat' || kind === 'crumbs' ? -4 : 0 });
    }
  }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; p.v.y += p.g * dt; p.s.position.addScaledVector(p.v, dt);
      p.s.material.opacity = Math.max(0, 1 - p.t / p.life);
      if (p.t >= p.life) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); }
    }
  }

  // ---- litter around Tribe Center: pick it up for a coin and cleaning skill
  const litter = [];
  const paperMat = new THREE.MeshStandardMaterial({ color: '#f4f1e9', roughness: 1, flatShading: true });
  const canMat = new THREE.MeshStandardMaterial({ color: '#d0453c', roughness: 0.4, metalness: 0.4 });
  let litterArea = null, litterT = 5;
  function spawnLitter() {
    if (!litterArea || litter.length >= 6) return;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2, r = litterArea.rMin + Math.random() * (litterArea.rMax - litterArea.rMin);
      const x = litterArea.c.x + Math.cos(a) * r, z = litterArea.c.z + Math.sin(a) * r, y = groundAt(x, z, litterArea.c.y + 1);
      if (blocked(x, z, y) || Math.abs(y - litterArea.c.y) > 0.3) continue;
      const can = Math.random() < 0.4;
      const m = new THREE.Mesh(can ? new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10) : new THREE.IcosahedronGeometry(0.12, 0), can ? canMat : paperMat);
      m.position.set(x, y + (can ? 0.07 : 0.09), z); if (can) m.rotation.set(Math.PI / 2, Math.random() * 6, 0); else m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      m.castShadow = true; scene.add(m); toonify?.(m);
      const spot = { kind: 'pickup', pos: new THREE.Vector3(x, y, z), face: 0, label: 'Pick up the litter', radius: 1.3, litter: m, lookAt: true };
      spots.push(spot); litter.push(spot); return;
    }
  }
  const setLitterArea = (c, rMin, rMax) => { litterArea = { c, rMin, rMax }; };

  // ---- running an activity
  let active = null;
  function start(spot, player) {
    stop(player, true);
    const k = KINDS[spot.kind];
    active = { spot, k, t: 0, beatT: 0, fxT: 0, idx: 0, faceBase: spot.face, from: player.pos.clone() };
    if (spot.lookAt) spot.face = Math.atan2(spot.pos.x - player.pos.x, spot.pos.z - player.pos.z);
    else { player.pos.copy(spot.pos); player.vy = 0; }
    player.face = spot.face; active.faceBase = spot.face;
    if (k.prop && player.obj) {
      const arm = player.obj.getObjectByName('arm-right'), prop = makeProp(k.prop);
      if (arm) { arm.add(prop); prop.position.copy(HAND); prop.scale.setScalar(1 / arm.getWorldScale(new THREE.Vector3()).x); }
      else { player.obj.add(prop); prop.position.set(0.16, 0.3, 0.12); prop.scale.setScalar(1 / 2.5); }
      active.prop = prop;
    }
    if (k.custom === 'fish') startFishing(spot);
    bar.querySelector('#actTxt').textContent = k.custom === 'fish' ? 'Casting…' : k.verb; bar.classList.add('on');
    sfx?.click?.();
  }
  function stop(player, quiet) {
    if (!active) return;
    active.prop?.removeFromParent();
    if (active.fish) { scene.remove(active.fish.bobber, active.fish.line, active.fish.bang); active.fish.catchMesh && scene.remove(active.fish.catchMesh); }
    if (active.spot.returnTo) { player.pos.copy(active.from); player.vy = 0; }   // step back off the bench
    if (!quiet && active.t < active.k.dur) toast(`Stopped ${active.k.verb.toLowerCase()}.`, 1400);
    active = null; bar.classList.remove('on');
  }
  function finish(player) {
    const a = active, k = a.k;
    stop(player, true);
    save.done++;
    game.xp(k.dur > 3 ? 6 : 2);
    if (k.quest) game.event(k.quest);
    if (k.coin) { backpack.earn?.(k.coin); }
    if (k.item) { const id = k.item[Math.floor(Math.random() * k.item.length)]; backpack.add(id); setTimeout(() => toast(`Added to your backpack: ${id.replace('-', ' ')}.`, 2400), 1600); }
    if (a.spot.litter) { scene.remove(a.spot.litter); spots.splice(spots.indexOf(a.spot), 1); litter.splice(litter.indexOf(a.spot), 1); toast('Litter in the bin. +1 coin, +cleaning.', 1800); }
    else toast(`${k.verb}: done.`, 1500);
    persist(); drawHud();
  }

  // music and sound tied to the activity's beat
  const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
  function beat(k, i) {
    if (k.music === 'dj') { sfx?.kick?.(); if (i % 2) sfx?.hat?.(); if (i % 16 === 15) sfx?.scratch?.(); }
    else if (k.music === 'dance') { sfx?.kick?.(); if (i % 2) sfx?.hat?.(); }
    else if (k.music === 'sing') sfx?.note?.(SCALE[[0, 2, 4, 5, 4, 2, 3, 1][i % 8]], 0.4);
    else if (k.beat === 'punch' || k.beat === 'thud') sfx?.thud?.();
  }

  function skillUp(name, dt) {
    const before = levelOf(save.skills[name]); save.skills[name] += dt;
    const after = levelOf(save.skills[name]);
    if (after > before) { toast(`${SKILLS[name]} level ${after}!`, 2600); sfx?.level?.(); game.burst?.(lastPlayerPos, 20, '#72C6BD'); }
  }
  let lastPlayerPos = new THREE.Vector3();

  // returns the animation to play while active, or null
  function update(dt, player, moving) {
    mountHud();
    lastPlayerPos.copy(player.pos);
    // needs drift down slowly; hints when one gets low
    for (const [k] of NEEDS) {
      if (!active || !(KINDS[active.spot.kind].needs[k] > 0)) save.needs[k] = clamp(save.needs[k] - DECAY[k] * dt);
      if (save.needs[k] < 22 && (hintT[k] || 0) < performance.now()) { hintT[k] = performance.now() + 180000; toast(HINTS[k], 5000); }
    }
    litterT -= dt; if (litterT <= 0) { litterT = 25 + Math.random() * 20; spawnLitter(); }
    updateParts(dt);
    saveT += dt; if (saveT > 5) { saveT = 0; persist(); drawHud(); }
    if (!active) return null;
    if (moving) { stop(player); return null; }
    const a = active, k = a.k;
    a.t += dt;
    if (k.custom === 'fish') return updateFishing(dt, player);
    for (const [n, v] of Object.entries(k.needs)) save.needs[n] = clamp(save.needs[n] + v * dt);
    if (k.skill) skillUp(k.skill, dt);
    const cyc = k.cycle || 1e9;
    a.beatT += dt; const step = k.music === 'sing' ? 0.4 : k.music ? 0.47 : cyc;
    if (a.beatT >= step) { a.beatT -= step; beat(k, a.idx++); }
    if (k.spin) player.face = a.faceBase + Math.sin(a.t * 1.7) * 0.9;
    if (k.sway && a.prop) a.prop.rotation.z = Math.sin(a.t * 5) * 0.35;
    // particles from the head, the hands or the spot's own anchor (a shower head)
    a.fxT -= dt;
    if (k.fx && a.fxT <= 0) {
      const head = player.pos.clone().setY(player.pos.y + 1.6);
      if (k.fx === 'water') { emit('water', (a.spot.anchor || head.clone().setY(player.pos.y + 2.4)), 3, 0.5); a.fxT = 0.05; }
      else if (k.fx === 'dust') { emit('dust', player.pos.clone().add(new THREE.Vector3(Math.sin(player.face) * 0.7, 0.1, Math.cos(player.face) * 0.7)), 1, 0.4); a.fxT = 0.3; }
      else if (k.fx === 'bubbles') { emit('bubbles', player.pos.clone().setY(player.pos.y + 0.1 - (k.sink || 0)), 2, 1.4); a.fxT = 0.2; }
      else if (k.fx === 'crumbs') { emit('crumbs', head.clone().setY(player.pos.y + 1.2), 1, 0.2); a.fxT = 0.5; }
      else { emit(k.fx, head, 1, 0.4); a.fxT = k.fx === 'notes' ? 0.35 : k.fx === 'sparkle' ? 0.25 : 0.6; }
    }
    // progress ring
    const ring = bar.querySelector('#actRing'); ring.style.strokeDashoffset = 94.25 * (1 - Math.min(1, a.t / k.dur));
    if (a.t >= k.dur) { finish(player); return null; }
    return k.anims[Math.floor(a.t / cyc) % k.anims.length];
  }
  // ---- fishing: cast, wait for a bite, press E in time, the fish jumps into your hand
  const bobberMat = new THREE.MeshStandardMaterial({ color: '#e5484d', roughness: 0.5 }), lineMat = new THREE.LineBasicMaterial({ color: '#f4f1e9', transparent: true, opacity: 0.8 });
  function startFishing(spot) {
    const bobber = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), bobberMat), b2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    b2.position.y = 0.07; bobber.add(b1, b2); scene.add(bobber);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat); line.frustumCulled = false; scene.add(line);
    const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(x => { x.fillStyle = '#F2C06B'; x.strokeStyle = '#10151D'; x.lineWidth = 5; x.font = '900 54px system-ui'; x.textAlign = 'center'; x.strokeText('!', 32, 52); x.fillText('!', 32, 52); }), transparent: true, depthWrite: false }));
    bang.scale.setScalar(0.6); bang.visible = false; scene.add(bang);
    active.fish = { phase: 'cast', t: 0, bobber, line, bang, to: spot.cast.clone(), misses: 0, wait: 2 + Math.random() * 4, window: 0.9 };
  }
  const tipWorld = player => active.prop?.userData.tip ? active.prop.localToWorld(active.prop.userData.tip.clone()) : player.pos.clone().setY(player.pos.y + 1.6);
  function pickCatch() {
    const lv = levelOf(save.skills.fishing);
    const pool = CATCHES.map(([id, name, color, w, value]) => [id, name, color, value, w * (value >= 10 ? 1 + 0.25 * (lv - 1) : 1)]);
    let r = Math.random() * pool.reduce((a, c) => a + c[4], 0);
    for (const c of pool) { r -= c[4]; if (r <= 0) return c; }
    return pool[0];
  }
  function updateFishing(dt, player) {
    const f = active.fish; f.t += dt;
    const tip = tipWorld(player), water = 0.02;
    if (f.phase === 'cast') {
      const u = Math.min(1, f.t / 0.6);
      f.bobber.position.lerpVectors(tip, f.to.clone().setY(water), u); f.bobber.position.y += Math.sin(Math.PI * u) * 1.4;
      if (u >= 1) { f.phase = 'wait'; f.t = 0; sfx?.splash?.(); bar.querySelector('#actTxt').textContent = 'Waiting for a bite…'; }
    } else if (f.phase === 'wait') {
      f.bobber.position.set(f.to.x, water + Math.sin(f.t * 3) * 0.02, f.to.z);
      if (f.t > f.wait) { f.phase = 'bite'; f.t = 0; f.window = 0.9 + 0.06 * (levelOf(save.skills.fishing) - 1); sfx?.note?.(880, 0.15); bar.querySelector('#actTxt').textContent = 'A bite! Press E'; }
    } else if (f.phase === 'bite') {
      f.bobber.position.set(f.to.x, water - 0.1 + Math.sin(f.t * 30) * 0.03, f.to.z);
      if (f.t > f.window) {
        f.misses++; f.phase = 'wait'; f.t = 0; f.wait = 2 + Math.random() * 4; bar.querySelector('#actTxt').textContent = 'It got away. Waiting…';
        if (f.misses >= 3) { toast('The fish are not biting here. Try again in a moment.', 2400); stop(player, true); return null; }
      }
    } else if (f.phase === 'caught') {
      const u = Math.min(1, f.t / 0.8), hand = player.pos.clone().setY(player.pos.y + 1.1);
      f.catchMesh.position.lerpVectors(f.to.clone().setY(water), hand, u); f.catchMesh.position.y += Math.sin(Math.PI * u) * 1.6; f.catchMesh.rotation.z += dt * 10;
      f.bobber.position.lerpVectors(f.to.clone().setY(water), tip, u);
      if (u >= 1) landCatch(player);
      else updateLine(tip, f);
      return 'interact-left';
    }
    f.bang.visible = f.phase === 'bite'; if (f.bang.visible) f.bang.position.copy(f.bobber.position).setY(f.bobber.position.y + 0.7);
    updateLine(tip, f);
    for (const [n, v] of Object.entries(KINDS.fish.needs)) save.needs[n] = clamp(save.needs[n] + v * dt);
    return f.phase === 'cast' ? 'interact-right' : 'holding-both';
  }
  function updateLine(tip, f) { const pos = f.line.geometry.attributes.position; pos.setXYZ(0, tip.x, tip.y, tip.z); pos.setXYZ(1, f.bobber.position.x, f.bobber.position.y + 0.05, f.bobber.position.z); pos.needsUpdate = true; }
  function reel(player) {
    const f = active?.fish; if (!f || f.phase !== 'bite') return false;
    const [id, name, color, value] = pickCatch();
    f.phase = 'caught'; f.t = 0; f.bang.visible = false; f.result = { id, name, value, cm: id === 'boot' || id === 'bottle' ? 0 : Math.round(14 + Math.random() * (value >= 10 ? 50 : 26)) };
    const m = new THREE.Mesh(id === 'boot' ? new THREE.BoxGeometry(0.25, 0.3, 0.12) : id === 'bottle' ? new THREE.CylinderGeometry(0.06, 0.07, 0.32, 10) : new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: id === 'koi' ? 0.5 : 0 }));
    if (id !== 'boot' && id !== 'bottle') m.scale.set(1.6, 0.8, 0.5);
    f.catchMesh = m; scene.add(m); sfx?.splash?.();
    bar.querySelector('#actTxt').textContent = 'Reeling in…';
    return true;
  }
  function landCatch(player) {
    const r = active.fish.result;
    backpack.add('fish-' + r.id); save.catches++;
    skillUp('fishing', r.value >= 10 ? 10 : 4);
    game.xp(r.value >= 10 ? 12 : 5); game.event('fish');
    game.burst?.(player.pos, r.value >= 10 ? 26 : 12, r.value >= 10 ? '#F2C06B' : '#72C6BD');
    sfx?.[r.value >= 10 ? 'quest' : 'vibe']?.();
    toast(r.id === 'boot' ? 'You fished out an old boot. It goes in the backpack anyway.' : r.id === 'bottle' ? 'A message in a bottle! Read it in your backpack.' : `You caught a ${r.name}${r.cm ? ` (${r.cm} cm)` : ''}! It is in your backpack. Sell it there for ${r.value} coins.`, 3800);
    stop(player, true); persist();
  }
  // while a fish is biting, E reels it in
  const reelAction = player => active?.fish?.phase === 'bite' ? { label: 'Reel it in!', action: () => reel(player) } : null;
  const setFishingSpots = list => { for (let i = spots.length - 1; i >= 0; i--) if (spots[i].kind === 'fish') spots.splice(i, 1); addSpots(list); };

  const yOffset = () => (active?.k.sink ? -active.k.sink : 0);

  // ---- the phone's Life app
  function render(b, { goPlace }) {
    const row = (html, cls = '') => `<div class="row ${cls}">${html}</div>`;
    const where = [['Vibe Gym & Spa', 'gym', 'Weights, boxing, treadmills, jumping jacks, showers, hot tub'], ['Club Vibe', 'club', 'DJ booth, karaoke stage, dance floor, bar'],
      ['Tribe International', 'airport', 'Airport terminal: check in, the shop, the café, watch the planes land and take off'],
      ['Tribe Center', 'center', 'Café food, benches to nap on, litter to pick up, sweeping, fishing from the beach']];
    b.innerHTML = `<style>.lf-bar{height:8px;background:#263040;border-radius:4px;overflow:hidden;margin-top:5px}.lf-bar i{display:block;height:100%;border-radius:4px}
      .lf-h{font-size:13px;color:#9aa4ae;margin:12px 4px 4px;text-transform:uppercase;letter-spacing:.5px}</style>
      <div class="lf-h">Needs</div>
      ${NEEDS.map(([k, n, c]) => row(`<div style="flex:1"><b>${n}</b> <small style="display:inline">${Math.round(save.needs[k])}%</small><div class="lf-bar"><i style="width:${save.needs[k]}%;background:${c}"></i></div></div>`)).join('')}
      <div class="lf-h">Skills</div>
      ${Object.entries(SKILLS).map(([k, n]) => { const lv = levelOf(save.skills[k]), a = xpFor(lv), z = xpFor(lv + 1), pct = Math.round((save.skills[k] - a) / (z - a) * 100);
        return row(`<div style="flex:1"><b>${n}</b> <small style="display:inline">level ${lv}</small><div class="lf-bar"><i style="width:${pct}%;background:#72C6BD"></i></div></div>`); }).join('')}
      <div class="lf-h">Things to do</div>
      ${where.map(([n, id, what]) => row(`<div style="flex:1"><b>${n}</b><small>${what}</small></div><span class="r">Go ›</span>`, 'go-' + id)).join('')}
      <div class="lf-h">${save.done} activities done</div>`;
    for (const [, id] of where) b.querySelector('.go-' + id).onclick = () => goPlace(id);
  }

  return { addSpots, spots: () => spots, start, stop, update, yOffset, render, setLitterArea, reelAction, reel, setFishingSpots, catches: () => save.catches, isActive: () => !!active, needs: () => ({ ...save.needs }), skills: () => ({ ...save.skills }) };
}
