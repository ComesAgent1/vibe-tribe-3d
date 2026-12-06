// Live multiplayer: everyone on the world at the same time sees each other. Each browser sends its
// position a few times a second (POST /api/presence) and the server batches everyone's positions
// out over the live stream ("players" / "leave"). Other people get an avatar with their look, a
// name tag and their current animation, smoothed between updates. Chat: Enter to type; messages
// float over the speaker's head and land in the chat panel, tagged with the room they were in.
import * as THREE from 'three';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createMultiplayer({ scene, spawn, cache, paint, tag, AVATARS, player, look, roomAt, roomName, toast, sfx }) {
  let sid = null;
  try { sid = localStorage.getItem('vt-sid'); } catch {}
  if (!/^[A-Za-z0-9]{8,32}$/.test(sid || '')) { sid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); try { localStorage.setItem('vt-sid', sid); } catch {} }

  const others = new Map();   // sid -> { o, mixer, acts, cur, to, face, anim, nameTag, bubble, bubbleT, room }
  const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);

  // ---- chat panel
  const css = document.createElement('style');
  css.textContent = `
  #chat { position:fixed; left:14px; bottom:104px; width:min(340px, calc(100vw - 28px)); z-index:4; display:grid; gap:4px; pointer-events:none; font:13px/1.35 system-ui; }
  #chat .msg { background:rgba(13,19,27,.55); -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px); color:#fff; border-radius:12px; padding:6px 10px; transition:opacity 1s; box-shadow:inset 0 1px 0 rgba(255,255,255,.18); }
  #chat .msg b { color:#F2C06B; } #chat .msg small { color:rgba(255,255,255,.55); margin-left:4px; } #chat .msg.me b { color:#72C6BD; }
  #chat .old { opacity:0; }
  #chat form { pointer-events:auto; display:none; gap:6px; } #chat.typing form { display:flex; } #chat.typing .msg { opacity:1; }
  #chat input { flex:1; font:inherit; font-size:14px; color:#fff; background:rgba(13,19,27,.78); border:1px solid rgba(255,255,255,.25); border-radius:12px; padding:9px 12px; outline:none; }
  #chat .hint { color:rgba(255,255,255,.7); font-size:11.5px; padding-left:4px; }
  .tag.bubble { background:#fff; color:#10151D; border:0; border-radius:12px; padding:5px 10px; max-width:220px; white-space:normal; text-align:center; font:600 13px system-ui; box-shadow:0 4px 14px rgba(0,0,0,.25); }
  .tag.who { background:rgba(13,19,27,.62); border:1px solid rgba(255,255,255,.3); }
  @media (max-width:1100px) { #chat { bottom:150px; } }`;
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'chat';
  panel.innerHTML = `<div id="chatLog" style="display:grid;gap:4px"></div><form id="chatForm"><input id="chatIn" maxlength="140" placeholder="Say something…  (Enter to send, Esc to close)" autocomplete="off"></form>`;
  document.body.appendChild(panel);
  const log = panel.querySelector('#chatLog'), input = panel.querySelector('#chatIn');
  function addLine(m) {
    const d = document.createElement('div'); d.className = 'msg' + (m.sid === sid ? ' me' : '');
    d.innerHTML = `<b>${esc(m.name)}</b>${m.room ? `<small>@${esc(roomName(m.room))}</small>` : ''} ${esc(m.text)}`;
    log.appendChild(d); while (log.children.length > 6) log.firstChild.remove();
    setTimeout(() => d.classList.add('old'), 12000);
  }
  function openChat() { panel.classList.add('typing'); input.value = ''; setTimeout(() => input.focus(), 0); }
  function closeChat() { panel.classList.remove('typing'); input.blur(); }
  panel.querySelector('#chatForm').onsubmit = async e => {
    e.preventDefault(); const text = input.value.trim(); closeChat(); if (!text) return;
    const r = await post('api/chat', { sid, text, room: roomAt(player.pos) });
    if (r && !r.ok) { const j = await r.json().catch(() => ({})); toast(j.error || 'Message not sent.'); }
  };
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeChat(); } });
  const isTyping = () => panel.classList.contains('typing');

  // ---- other people's avatars
  function avatarFor(p) {
    let a = others.get(p.sid);
    const body = AVATARS[((p.look?.body ?? 0) % AVATARS.length + AVATARS.length) % AVATARS.length];
    if (a && a.body !== body) { scene.remove(a.o); others.delete(p.sid); a = null; }
    if (!a) {
      if (!cache[body]) return null;
      const o = spawn(body); o.scale.setScalar(2.5); paint(o, p.look?.hue ?? 0, p.look?.sat ?? 1); scene.add(o);
      o.position.set(p.x, p.y, p.z); o.rotation.y = p.face || 0;
      const mixer = new THREE.AnimationMixer(o), acts = {};
      for (const n of ['idle', 'walk', 'sprint', 'jump', 'emote-yes', 'emote-no', 'drive', 'holding-right', 'holding-both', 'sit', 'pick-up', 'interact-right', 'interact-left', 'attack-melee-right', 'attack-melee-left', 'attack-kick-right', 'attack-kick-left']) {
        const clip = THREE.AnimationClip.findByName(cache[body].animations, n); if (clip) acts[n] = mixer.clipAction(clip);
      }
      const nameTag = tag(esc(p.name), 'tag who'); nameTag.position.set(0, 1.02, 0); o.add(nameTag);
      a = { o, mixer, acts, cur: null, body, to: new THREE.Vector3(p.x, p.y, p.z), face: p.face || 0, anim: 'idle', nameTag, bubble: null, bubbleT: 0, look: '' };
      others.set(p.sid, a);
      if (others.size <= 12) toast(`${p.name} is here.`, 2200);
    }
    const lk = JSON.stringify(p.look || {}); if (lk !== a.look) { paint(a.o, p.look?.hue ?? 0, p.look?.sat ?? 1); a.look = lk; }
    a.to.set(p.x, p.y, p.z); a.face = p.face || 0; a.anim = p.anim || 'idle'; a.room = p.room; a.name = p.name; a.seen = performance.now();
    if (a.nameTag.element.textContent !== p.name) a.nameTag.element.textContent = p.name;
    return a;
  }
  function play(a, n) { const act = a.acts[n] || a.acts.idle; if (!act || a.cur === act) return; act.reset().fadeIn(0.15).play(); a.cur?.fadeOut(0.15); a.cur = act; }
  function bubble(o, text) {
    let b = o.userData.bubble;
    if (!b) { b = tag('', 'tag bubble'); b.position.set(0, 1.32, 0); o.add(b); o.userData.bubble = b; }
    b.element.textContent = text; b.visible = true; o.userData.bubbleT = 6;
  }

  const onPlayers = list => { for (const p of list) if (p.sid !== sid) avatarFor(p); };
  const onLeave = ({ sid: s }) => { const a = others.get(s); if (a) { scene.remove(a.o); others.delete(s); } };
  const onChat = m => {
    addLine(m); if (m.sid !== sid) sfx?.click?.();
    if (m.sid === sid) bubble(player.obj, m.text);
    else { const a = others.get(m.sid); if (a) bubble(a.o, m.text); }
  };

  // ---- sending my position
  let sendT = 0, beatT = 0, last = { x: 1e9, z: 1e9, face: 0, anim: '' };
  function update(dt, anim) {
    sendT -= dt; beatT -= dt;
    const p = player.pos, moved = Math.hypot(p.x - last.x, p.z - last.z) > 0.05 || Math.abs(player.face - last.face) > 0.1 || anim !== last.anim;
    if ((moved && sendT <= 0) || beatT <= 0) {
      sendT = 0.33; beatT = 4; last = { x: p.x, z: p.z, face: player.face, anim };
      post('api/presence', { sid, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), face: +player.face.toFixed(2), anim, look: { body: look.body, hue: look.hue, sat: look.sat }, room: roomAt(p) });
    }
    const now = performance.now();
    for (const [s, a] of others) {
      if (now - a.seen > 15000) { onLeave({ sid: s }); continue; }
      const d = a.o.position.distanceTo(a.to);
      if (d > 30) a.o.position.copy(a.to); else a.o.position.lerp(a.to, Math.min(1, dt * 8));
      let df = a.face - a.o.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); a.o.rotation.y += df * Math.min(1, dt * 10);
      play(a, a.anim);
      if (a.o.position.distanceTo(p) < 90) a.mixer.update(dt);
    }
    for (const o of [player.obj, ...[...others.values()].map(a => a.o)]) {
      if (o?.userData.bubbleT > 0) { o.userData.bubbleT -= dt; if (o.userData.bubbleT <= 0 && o.userData.bubble) o.userData.bubble.visible = false; }
    }
  }
  addEventListener('pagehide', () => { try { navigator.sendBeacon('api/presence/leave', JSON.stringify({ sid })); } catch {} });

  return { update, onPlayers, onLeave, onChat, openChat, closeChat, isTyping, count: () => others.size, sid: () => sid, history: async room => (await fetch('api/chat' + (room ? '?room=' + encodeURIComponent(room) : '')).then(r => r.json()).catch(() => ({ messages: [] }))).messages };
}
