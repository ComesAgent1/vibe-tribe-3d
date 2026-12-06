// Game feel: collectable "vibes", XP and levels, quests, island discovery cards, sparkles,
// a minimap and synthesized sound + music. Progress is saved in localStorage.
import * as THREE from 'three';

const QUESTS = [
  { id: 'discover3', text: 'Discover 3 islands', goal: 3, on: 'discover' },
  { id: 'vibes10', text: 'Collect 10 vibes', goal: 10, on: 'vibe' },
  { id: 'profile', text: 'Open a project profile', goal: 1, on: 'profile' },
  { id: 'arch', text: 'Walk through the gold arch', goal: 1, on: 'arch' },
  { id: 'vote', text: 'Upvote a project you like', goal: 1, on: 'vote' },
  { id: 'boat', text: 'Take a boat out on the river', goal: 1, on: 'boat' },
  { id: 'hq', text: 'Visit the servers at AI HQ', goal: 1, on: 'hq' },
  { id: 'discover8', text: 'Discover 8 islands', goal: 8, on: 'discover' },
  { id: 'guestbook', text: 'Sign a guestbook', goal: 1, on: 'guestbook' },
  { id: 'buoy', text: 'Find an open island buoy', goal: 1, on: 'buoy' },
  { id: 'vibes40', text: 'Collect 40 vibes', goal: 40, on: 'vibe' },
  { id: 'tour', text: 'Take the guided tour', goal: 1, on: 'tour' },
  { id: 'build', text: 'Open the room builder (B) and meet the agent routes', goal: 1, on: 'builder' },
  { id: 'arcade', text: 'Play a game at the Vibe Arcade', goal: 1, on: 'arcade' },
  { id: 'workout', text: 'Work out 3 times at Vibe Gym', goal: 3, on: 'workout' },
  { id: 'shower', text: 'Take a shower at the spa', goal: 1, on: 'shower' },
  { id: 'perform', text: 'Sing karaoke or DJ at Club Vibe', goal: 1, on: 'perform' },
  { id: 'dance', text: 'Dance at Club Vibe', goal: 1, on: 'dance' },
  { id: 'clean', text: 'Clean up: pick up litter or sweep 3 times', goal: 3, on: 'clean' },
  { id: 'fish', text: 'Catch 3 things while fishing', goal: 3, on: 'fish' },
  { id: 'support', text: 'Support a project with coins', goal: 1, on: 'support' },
  { id: 'goal', text: 'Add coins to the community goal', goal: 1, on: 'goal' },
  { id: 'planes', text: 'Watch the planes at Tribe International', goal: 1, on: 'planes' },
  { id: 'demo', text: 'Try a project demo (profile → Demo)', goal: 1, on: 'demo' },
  { id: 'follow', text: 'Follow a project', goal: 1, on: 'follow' },
  { id: 'rsvp', text: 'RSVP to a room meetup', goal: 1, on: 'rsvp' },
  { id: 'testimonial', text: 'Leave a testimonial for a project', goal: 1, on: 'testimonial' },
  { id: 'collection', text: 'Start a collection of projects', goal: 1, on: 'collection' },
  { id: 'space', text: 'Fly to space from Vibe Space Center', goal: 1, on: 'space' },
  { id: 'rides', text: 'Ride 3 different rides at Vibe Land', goal: 3, on: 'ride' },
  { id: 'isles', text: 'Visit Vibe Land, Lighthouse Point and Palm Cove', goal: 3, on: 'isle' },
  { id: 'climb', text: 'Climb the lighthouse', goal: 1, on: 'climb' },
  { id: 'chat', text: 'Say hi in the chat (Enter)', goal: 1, on: 'chat' },
  { id: 'poll', text: 'Vote in a poll', goal: 1, on: 'poll' },
  { id: 'vibecode', text: 'Vibe-code an app on your laptop (L) and ship it', goal: 1, on: 'vibecode' },
  { id: 'dash30', text: 'Score 30 in Vibe Dash', goal: 1, on: 'dash30' },
  { id: 'pongwin', text: 'Win a game of air hockey', goal: 1, on: 'pongwin' },
];
const XP = { arcade: 10, dash30: 30, pongwin: 30, vibe: 5, discover: 25, profile: 10, vote: 15, guestbook: 20, boat: 15, hq: 25, shuttle: 10, buoy: 10, arch: 10, tour: 15, builder: 20, vibecode: 25, chat: 10, poll: 10, ride: 15, isle: 25, space: 60, climb: 15, ringtoss: 5, demo: 10, follow: 10, rsvp: 15, testimonial: 15, collection: 15, listen: 5, planes: 12, fish: 6, support: 20, goal: 15, workout: 8, shower: 10, perform: 15, dance: 12, clean: 6, quest: 40 };
const levelOf = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const xpFor = lv => (lv - 1) * (lv - 1) * 40;

export function createGame({ scene, store, toast, camera }) {
  const save = store.get('vt-game', null) || { xp: 0, vibes: [], discovered: [], counts: {}, done: [], once: [] };
  const persist = () => store.set('vt-game', save);
  const got = new Set(save.vibes), discovered = new Set(save.discovered), once = new Set(save.once);

  // ---------------------------------------------------------------- HUD
  const css = document.createElement('style');
  css.textContent = `
  #game { position:fixed; top:64px; left:14px; width:min(270px, calc(100vw - 28px)); display:grid; gap:6px; pointer-events:none; z-index:3; font-family:'Patrick Hand', system-ui, sans-serif; }
  #game .card { background:rgba(16,21,29,.88); border:1px solid rgba(244,241,233,.16); border-radius:9px; padding:7px 10px; color:#F4F1E9; }
  #game .lv { display:flex; align-items:center; gap:8px; font-size:16px; }
  #game .lv b { background:#F2C06B; color:#1a1408; border-radius:6px; padding:0 7px; font-size:15px; }
  #game .bar { height:7px; background:#263040; border-radius:4px; overflow:hidden; margin-top:5px; }
  #game .bar i { display:block; height:100%; background:linear-gradient(90deg,#72C6BD,#F2C06B); transition:width .4s; }
  #game .vb { margin-left:auto; color:#F2C06B; }
  #game .q { font-size:14.5px; display:grid; gap:4px; }
  #game .q div { display:flex; gap:6px; align-items:center; }
  #game .q span { margin-left:auto; color:#9aa4ae; font-size:13px; }
  #game .q .ok { color:#7cf08a; }
  #discover { position:fixed; left:50%; top:24%; transform:translate(-50%,-50%) scale(.9); text-align:center; pointer-events:none; opacity:0; transition:opacity .35s, transform .35s; z-index:7;
    font-family:'Patrick Hand', system-ui; color:#fff; text-shadow:0 3px 0 #10151D, 0 0 18px rgba(0,0,0,.45); }
  #discover.on { opacity:1; transform:translate(-50%,-50%) scale(1); }
  #discover small { display:block; font-size:20px; color:#F2C06B; letter-spacing:2px; }
  #discover b { display:block; font-size:54px; line-height:1.05; }
  #discover em { display:block; font-size:18px; font-style:normal; color:#cfe8f2; }
  #minimap { position:fixed; right:14px; bottom:14px; width:150px; height:150px; border-radius:50%; border:2px solid rgba(244,241,233,.5); background:rgba(16,21,29,.55); z-index:2; pointer-events:none; }
  .touch #minimap { bottom:auto; top:110px; width:110px; height:110px; }
  @media (max-width:640px){ #game { top:58px; width:200px } #game .q { display:none } }`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'game';
  hud.innerHTML = `<div class="card"><div class="lv"><b id="gLv">Lv 1</b><span id="gXp">0 XP</span><span class="vb"><i class="gem"></i><span id="gVb">0</span></span></div><div class="bar"><i id="gBar"></i></div></div><div class="card q" id="gQ"></div>`;
  document.body.appendChild(hud);
  const card = document.createElement('div'); card.id = 'discover'; document.body.appendChild(card);
  const mini = document.createElement('canvas'); mini.id = 'minimap'; mini.width = mini.height = 300; document.body.appendChild(mini);
  const $ = id => document.getElementById(id);

  function renderHud() {
    const lv = levelOf(save.xp), a = xpFor(lv), b = xpFor(lv + 1);
    $('gLv').textContent = 'Lv ' + lv; $('gXp').textContent = `${save.xp} XP`; $('gVb').textContent = got.size;
    $('gBar').style.width = Math.round((save.xp - a) / (b - a) * 100) + '%';
    const active = QUESTS.filter(q => !save.done.includes(q.id)).slice(0, 3);
    $('gQ').innerHTML = active.length ? active.map(q => `<div>◇ ${q.text}<span>${Math.min(q.goal, progress(q))}/${q.goal}</span></div>`).join('')
      : '<div class="ok">All quests done. Legend!</div>';
  }
  const progress = q => q.on === 'discover' ? discovered.size : q.on === 'vibe' ? got.size : save.counts[q.on] || 0;

  // ---------------------------------------------------------------- sound (synthesized, no files)
  let ac = null, master = null, musicGain = null, muted = store.get('vt-muted', false), musicTimer = null;
  function audio() {
    if (ac) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    return ac;
  }
  function tone(freq, t0, dur, type = 'sine', vol = 0.25, dest) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g); g.connect(dest || master); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  const sfx = {
    vibe: () => { tone(988, 0, 0.12, 'triangle', 0.2); tone(1319, 0.07, 0.18, 'triangle', 0.2); },
    discover: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.4, 'triangle', 0.18)),
    level: () => [392, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.35, 'square', 0.08)),
    quest: () => [659, 880, 1175].forEach((f, i) => tone(f, i * 0.1, 0.45, 'triangle', 0.16)),
    jump: () => tone(330, 0, 0.15, 'sine', 0.08),
    click: () => tone(880, 0, 0.05, 'square', 0.04),
    clunk: () => { tone(90, 0, 0.18, 'square', 0.12); tone(60, 0.05, 0.25, 'sine', 0.25); },
    fizz: () => { for (let i = 0; i < 10; i++) tone(2400 + Math.random() * 2400, i * 0.025, 0.05, 'triangle', 0.025); },
    gulp: () => { tone(180, 0, 0.12, 'sine', 0.22); tone(120, 0.05, 0.12, 'sine', 0.18); },
    ahh: () => { tone(330, 0, 0.5, 'triangle', 0.06); tone(262, 0.15, 0.5, 'triangle', 0.05); },
    splash: () => {   // a short burst of filtered noise
      const a = audio(); if (!a) return;
      const len = a.sampleRate * 0.35, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.value = 0.5; src.connect(lp); lp.connect(g); g.connect(master); src.start();
      tone(620, 0.02, 0.12, 'sine', 0.08);
    },
    kick: () => { tone(120, 0, 0.09, 'sine', 0.45); tone(55, 0.02, 0.22, 'sine', 0.5); },
    hat: () => { const a = audio(); if (!a) return; const len = a.sampleRate * 0.05, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); const src = a.createBufferSource(), hp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.value = 0.18; src.connect(hp); hp.connect(g); g.connect(master); src.start(); },
    scratch: () => { tone(300, 0, 0.08, 'sawtooth', 0.06); tone(520, 0.08, 0.08, 'sawtooth', 0.06); tone(260, 0.16, 0.1, 'sawtooth', 0.05); },
    note: (f, dur = 0.3) => { tone(f, 0, dur, 'triangle', 0.12); tone(f * 2, 0, dur * 0.6, 'sine', 0.03); },
    thud: () => { tone(90, 0, 0.12, 'square', 0.1); tone(60, 0.01, 0.15, 'sine', 0.3); },
    clink: () => { tone(1760, 0, 0.12, 'triangle', 0.08); tone(2637, 0.01, 0.1, 'sine', 0.05); },
    boom: () => { tone(55, 0, 1.6, 'sine', 0.5); tone(82.4, 0.02, 1.4, 'sine', 0.25); tone(110, 0.05, 1.2, 'triangle', 0.08); },
    chord: () => [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => tone(f, i * 0.06, 2.2, 'triangle', 0.09)),
    whoosh: () => {   // filtered noise swept upward
      const a = audio(); if (!a) return;
      const len = a.sampleRate * 1.4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
      const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(300, a.currentTime); bp.frequency.exponentialRampToValueAtTime(2600, a.currentTime + 1.3);
      g.gain.value = 0.35; src.connect(bp); bp.connect(g); g.connect(master); src.start();
    },
  };
  // gentle pentatonic loop: soft pad + plucked arpeggio
  function music(on) {
    clearInterval(musicTimer); musicTimer = null;
    if (!on || !audio()) return;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], chords = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]];
    let step = 0;
    musicTimer = setInterval(() => {
      if (ac.state !== 'running' || muted) return;
      const ch = chords[Math.floor(step / 8) % chords.length];
      if (step % 8 === 0) ch.forEach(n => tone(scale[n] / 2, 0, 2.6, 'sine', 0.05, musicGain));
      if (step % 2 === 0 || Math.random() < 0.3) tone(scale[ch[(step >> 1) % 3]] * (step % 4 === 3 ? 2 : 1), 0, 0.5, 'triangle', 0.06, musicGain);
      step++;
    }, 330);
  }
  function setMuted(m) { muted = m; store.set('vt-muted', m); if (master) master.gain.value = m ? 0 : 0.55; }

  // ---------------------------------------------------------------- XP, quests, discovery card
  let cardTimer = null;
  function showCard(top, big, sub) {
    card.innerHTML = `<small>${top}</small><b>${big}</b>${sub ? `<em>${sub}</em>` : ''}`; card.classList.add('on');
    clearTimeout(cardTimer); cardTimer = setTimeout(() => card.classList.remove('on'), 2600);
  }
  function gain(n, why) {
    const before = levelOf(save.xp); save.xp += n; const after = levelOf(save.xp);
    if (after > before) { sfx.level(); burst(null, 60, '#F2C06B'); showCard('LEVEL UP', `Level ${after}`, why ? `+${n} XP · ${why}` : ''); }
  }
  function checkQuests() {
    for (const q of QUESTS) if (!save.done.includes(q.id) && progress(q) >= q.goal) {
      save.done.push(q.id); gain(XP.quest); sfx.quest(); toast(`Quest complete: ${q.text}  +${XP.quest} XP`, 3200);
    }
  }
  // event(kind, key): key makes it count once (e.g. one profile per room)
  function event(kind, key) {
    if (key) { const k = kind + ':' + key; if (once.has(k)) return; once.add(k); save.once.push(k); }
    save.counts[kind] = (save.counts[kind] || 0) + 1;
    if (XP[kind]) gain(XP[kind]);
    checkQuests(); persist(); renderHud();
  }

  // ---------------------------------------------------------------- vibes (collectables)
  const orbGeo = new THREE.OctahedronGeometry(0.32, 0);
  const orbMat = new THREE.MeshStandardMaterial({ color: '#F2C06B', emissive: '#F2C06B', emissiveIntensity: 0.8, roughness: 0.3 });
  let spots = [], orbMesh = null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Vector3();
  // [{ id, pos: Vector3 }]
  function setSpots(list) {
    spots = list.filter(s => !got.has(s.id));
    if (orbMesh) { scene.remove(orbMesh); orbMesh.dispose(); }
    orbMesh = new THREE.InstancedMesh(orbGeo, orbMat, Math.max(1, spots.length)); orbMesh.count = spots.length; orbMesh.frustumCulled = false;
    scene.add(orbMesh);
  }

  // ---------------------------------------------------------------- sparkles
  const MAXP = 240, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(MAXP * 3), pVel = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: '#ffe3a0', size: 0.28, transparent: true, opacity: 0.95, depthWrite: false });
  const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
  let pNext = 0, burstAt = null;
  function burst(at, n = 18, color) {
    const c = at || burstAt; if (!c) return;
    if (color) pMat.color.set(color);
    for (let i = 0; i < n; i++) {
      const k = pNext++ % MAXP;
      pPos[k * 3] = c.x; pPos[k * 3 + 1] = c.y + 0.6; pPos[k * 3 + 2] = c.z;
      pVel[k * 3] = (Math.random() - .5) * 5; pVel[k * 3 + 1] = 2 + Math.random() * 4; pVel[k * 3 + 2] = (Math.random() - .5) * 5; pLife[k] = 0.9 + Math.random() * 0.5;
    }
  }

  // ---------------------------------------------------------------- per frame
  let miniT = 0, lastIsland = null;
  // islands: [{ id, name, x, z, r, color }], hqPos
  function update(dt, t, player, islands, extra) {
    burstAt = player;
    // orbs: bob, spin, pick up
    if (orbMesh) {
      for (let i = spots.length - 1; i >= 0; i--) {
        const s = spots[i], d = Math.hypot(s.pos.x - player.x, s.pos.z - player.z);
        if (d < 1.3 && Math.abs(s.pos.y - player.y - 0.9) < 1.8) {
          got.add(s.id); save.vibes.push(s.id); spots.splice(i, 1); orbMesh.count = spots.length;
          sfx.vibe(); burst(s.pos, 14, '#ffe3a0'); event('vibe');
          continue;
        }
      }
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        q.setFromAxisAngle(up, t * 2 + i);
        tmp.set(s.pos.x, s.pos.y + 0.9 + Math.sin(t * 2.4 + i) * 0.18, s.pos.z);
        orbMesh.setMatrixAt(i, m4.compose(tmp, q, one));
      }
      orbMesh.instanceMatrix.needsUpdate = true;
    }
    // sparkles
    let alive = 0;
    for (let k = 0; k < MAXP; k++) if (pLife[k] > 0) {
      pLife[k] -= dt; alive++;
      pVel[k * 3 + 1] -= 9 * dt;
      pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
      if (pLife[k] <= 0) pPos[k * 3 + 1] = -999;
    }
    if (alive) pGeo.attributes.position.needsUpdate = true;
    // discovery: first time you set foot on an island
    const here = islands.find(i => Math.hypot(i.x - player.x, i.z - player.z) < i.r);
    if (here && here.id !== lastIsland && !discovered.has(here.id)) {
      discovered.add(here.id); save.discovered.push(here.id); sfx.discover(); burst(player, 30, '#72C6BD');
      showCard('DISCOVERED', here.name, `+${XP.discover} XP`); event('discover');
    }
    lastIsland = here?.id || null;
    // minimap (a few times a second)
    miniT -= dt;
    if (miniT <= 0) { miniT = 0.15; drawMini(player, islands, extra); }
  }
  function drawMini(p, islands, extra) {
    const x = mini.getContext('2d'), W = 300, S = 1.15;   // 1.15 px per metre
    x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.clip();
    x.fillStyle = 'rgba(91,188,209,.55)'; x.fillRect(0, 0, W, W);
    const toMap = (wx, wz) => [W / 2 + (wx - p.x) * S, W / 2 + (wz - p.z) * S];
    for (const i of islands) {
      const [mx, my] = toMap(i.x, i.z); x.fillStyle = discovered.has(i.id) ? '#9fd46c' : '#6d8f5a';
      x.beginPath(); x.arc(mx, my, i.r * S, 0, 7); x.fill();
      x.fillStyle = i.color || '#F2C06B'; x.fillRect(mx - 5, my - 5, 10, 10);
    }
    if (extra?.arcade) { const [mx, my] = toMap(extra.arcade.x, extra.arcade.z); x.fillStyle = '#2a1f45'; x.fillRect(mx - 16, my - 10, 32, 20); x.fillStyle = '#ff7cc0'; x.font = '700 15px system-ui'; x.fillText('★', mx - 5, my + 6); }
    for (const pl of extra?.places || []) { const [mx, my] = toMap(pl.x, pl.z); x.fillStyle = pl.color; x.fillRect(mx - 14, my - 9, 28, 18); x.fillStyle = '#fff'; x.font = '700 13px system-ui'; x.textAlign = 'center'; x.fillText(pl.short, mx, my + 5); x.textAlign = 'left'; }
    if (extra?.hq) { const [mx, my] = toMap(extra.hq.x, extra.hq.z); x.fillStyle = '#2c3039'; x.fillRect(mx - 16, my - 10, 32, 20); x.fillStyle = '#F2C06B'; x.font = '700 16px system-ui'; x.fillText('AI', mx - 9, my + 6); }
    x.fillStyle = '#F2C06B'; for (const s of spots) { const [mx, my] = toMap(s.pos.x, s.pos.z); if (mx > 0 && mx < W && my > 0 && my < W) x.fillRect(mx - 1.5, my - 1.5, 3, 3); }
    x.restore();
    // you: an arrow pointing where the camera looks
    const yaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + Math.PI;
    x.save(); x.translate(W / 2, W / 2); x.rotate(-yaw + Math.PI);
    x.fillStyle = '#ffffff'; x.strokeStyle = '#10151D'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -14); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.stroke(); x.fill();
    x.restore();
  }

  renderHud();
  function status() {
    const lv = levelOf(save.xp), a = xpFor(lv), b = xpFor(lv + 1);
    return { level: lv, xp: save.xp, pct: Math.round((save.xp - a) / (b - a) * 100), vibes: got.size, discovered: discovered.size, discoveredIds: [...discovered],
      quests: QUESTS.map(q => ({ text: q.text, goal: q.goal, progress: Math.min(q.goal, progress(q)), done: save.done.includes(q.id) })).sort((p, q) => p.done - q.done) };
  }
  return { audio: () => audio(), master: () => { audio(); return master; }, status, event, xp: (n, why) => { gain(n, why); persist(); renderHud(); }, update, setSpots, sfx, music, setMuted, get muted() { return muted; }, unlock: () => { const a = audio(); a?.resume?.(); }, burst };
}
