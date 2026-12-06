// Your backpack: a real one on your character's back, and the inventory inside it, shown in the
// phone's Backpack app. Wallet (coins, arcade tickets, vibes), things you win or keep (claw-machine
// plushies, prize-counter trinkets, Vibe-Cola ring pulls, the AI HQ pin), a stamp for every island
// you discover, a badge for every quest and your last snapshots. Saved in localStorage.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ITEMS = {
  'laptop':        { name: 'Laptop', kind: 'laptop', color: '#c7ccd3', about: 'Your laptop: Vibe Code, the arcade, your projects and your agent. Press L.', use: 'Open laptop' },
  'plush-fox':     { name: 'Pixel Fox', kind: 'plush', color: '#f29b38', about: 'A plush from the Vibe Arcade claw machine.' },
  'plush-bunny':   { name: 'Byte Bunny', kind: 'plush', color: '#efe7dc', about: 'A plush from the Vibe Arcade claw machine.' },
  'plush-bear':    { name: 'Cache Bear', kind: 'plush', color: '#a0714f', about: 'A plush from the Vibe Arcade claw machine.' },
  'plush-frog':    { name: 'Commit Frog', kind: 'plush', color: '#5fbf5a', about: 'A plush from the Vibe Arcade claw machine.' },
  'plush-cat':     { name: 'Null Cat', kind: 'plush', color: '#4a5160', about: 'A plush from the Vibe Arcade claw machine.' },
  'plush-owl':     { name: 'Merge Owl', kind: 'plush', color: '#8a6cf0', about: 'A plush from the Vibe Arcade claw machine.' },
  'tribe-sticker': { name: 'Tribe sticker', kind: 'sticker', color: '#72C6BD', about: 'The three tiles of Vibe Tribe. 20 tickets at the prize counter.' },
  'arch-keychain': { name: 'Arch keychain', kind: 'keychain', color: '#F2C06B', about: 'A tiny gold arch. 40 tickets at the prize counter.' },
  'ring-pull':     { name: 'Vibe-Cola ring pull', kind: 'ring', color: '#d7dde3', about: 'Kept from a Vibe-Cola you finished.' },
  'server-pin':    { name: 'AI HQ pin', kind: 'pin', color: '#2c3039', about: 'Given to everyone who visits the servers at AI HQ.' },
  'boarding-pass': { name: 'Boarding pass', kind: 'pass', color: '#f4f1e9', about: 'From the Tribe International check-in. Crew only on the planes, but the pass is yours.' },
  'toy-plane':     { name: 'Toy plane', kind: 'plane', color: '#2f9c95', about: 'A little Vibe Air jet from the airport shop.' },
  'postcard':      { name: 'Airport postcard', kind: 'postcard', color: '#72C6BD', about: 'Greetings from Tribe International.' },
  'astronaut-suit': { name: 'Astronaut suit', kind: 'suit', color: '#f2f2ee', about: 'Flown to space and back from Vibe Space Center. Put it on or take it off here.', use: 'Wear / take off' },
  'golden-ticket': { name: 'Golden ticket', kind: 'ticket', color: '#F2C06B', about: 'Won on the prize wheel jackpot.' },
};
// what you can catch at the water's edge: [id, name, colour, weight (how common), coins when sold]
export const CATCHES = [
  ['sardine', 'Sardine', '#9fb4c7', 40, 2], ['mackerel', 'Mackerel', '#4f8fa8', 28, 3], ['bream', 'Sea bream', '#d9b3a0', 16, 6],
  ['trout', 'Rainbow trout', '#e48a9a', 12, 7], ['puffer', 'Pufferfish', '#e2c25a', 6, 10], ['salmon', 'Salmon', '#f08a5d', 6, 12],
  ['koi', 'Golden koi', '#F2C06B', 2, 30], ['boot', 'Old boot', '#6b5a4a', 8, 0], ['bottle', 'Message in a bottle', '#9fe7c9', 2, 15],
];
for (const [id, name, color, , value] of CATCHES) ITEMS['fish-' + id] = { name, color, value, kind: id === 'boot' ? 'boot' : id === 'bottle' ? 'bottle' : 'fish',
  about: id === 'boot' ? 'Someone lost this in the river. Worth nothing, but it is yours.' : id === 'bottle' ? 'The note inside says: "Every island is a project. Build yours." Sells for 15 coins.' : `Caught in the river around Tribe Center. Sells for ${value} coins.`,
  sell: value > 0 ? `Sell for ${value} coins` : null };
export const PLUSHIES = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'plush');
// community goals: everyone's coins pooled at the jar beside the Tribe Center board
export const GOALS = [['Fireworks over the arch', 120], ['Lanterns on every bridge', 240], ['A concert at Club Vibe', 400], ['A statue in Tribe Center', 600]];
// what the prize counter sells, most expensive first
export const PRIZES = [{ id: 'plush', cost: 60 }, { id: 'arch-keychain', cost: 40 }, { id: 'tribe-sticker', cost: 20 }];

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// small drawn icons, one per kind of thing
export function itemIcon(id) {
  const it = ITEMS[id], c = it.color;
  const svg = body => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
  switch (it.kind) {
    case 'plush': return svg(`<circle cx="11" cy="11" r="6" fill="${c}"/><circle cx="29" cy="11" r="6" fill="${c}"/><circle cx="20" cy="22" r="13" fill="${c}"/>
      <circle cx="15" cy="21" r="1.9" fill="#10151D"/><circle cx="25" cy="21" r="1.9" fill="#10151D"/><ellipse cx="20" cy="27" rx="4.5" ry="3" fill="rgba(255,255,255,.55)"/><path d="M18.6 26.4h2.8" stroke="#10151D" stroke-width="1.2" stroke-linecap="round"/>`);
    case 'sticker': return svg(`<g stroke="#10151D" stroke-width="1.4" stroke-linejoin="round"><path d="M20 6 32 13 20 20 8 13Z" fill="#F4F1E9"/><path d="M8 16 20 23v12L8 28Z" fill="${c}"/><path d="M32 16 20 23v12l12-7Z" fill="#F2C06B"/></g>`);
    case 'keychain': return svg(`<circle cx="20" cy="8" r="4.5" fill="none" stroke="#c9cfd4" stroke-width="2"/><path d="M11 34V22a9 9 0 0 1 18 0v12h-5V22a4 4 0 0 0-8 0v12Z" fill="${c}" stroke="#a5781f" stroke-width="1.2"/>`);
    case 'ring': return svg(`<ellipse cx="20" cy="22" rx="12" ry="9" fill="none" stroke="${c}" stroke-width="3.2"/><ellipse cx="20" cy="15" rx="5" ry="3.6" fill="${c}" stroke="#9aa4ae" stroke-width="1"/>`);
    case 'pin': return svg(`<circle cx="20" cy="20" r="14" fill="${c}" stroke="#72C6BD" stroke-width="2.4"/><rect x="13" y="12" width="14" height="4" rx="1" fill="#72C6BD"/><rect x="13" y="18" width="14" height="4" rx="1" fill="#72C6BD"/><rect x="13" y="24" width="14" height="4" rx="1" fill="#F2C06B"/>`);
    case 'laptop': return svg(`<rect x="8" y="8" width="24" height="16" rx="2" fill="#2b3039" stroke="${c}" stroke-width="2"/><path d="m14 14-2.5 2.5L14 19m12-5 2.5 2.5L26 19" stroke="#72C6BD" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M4 27h32l-2.5 4h-27Z" fill="${c}"/>`);
    case 'pass': return svg(`<rect x="5" y="11" width="30" height="18" rx="2" fill="${c}" stroke="#2f9c95" stroke-width="1.6"/><path d="M26 11v18" stroke="#9aa4ae" stroke-dasharray="2 2"/><path d="m10 20 6-2 3-4 1.5.5-1.5 4 4-1 1 1.5-4 2 .5 3-1.5.5-2-3-6 1Z" fill="#2f9c95"/>`);
    case 'plane': return svg(`<path d="M20 5c1.5 0 2 2 2 4v8l12 6v3l-12-3v7l4 3v2l-6-2-6 2v-2l4-3v-7l-12 3v-3l12-6V9c0-2 .5-4 2-4Z" fill="${c}" stroke="#10151D" stroke-width="1"/>`);
    case 'postcard': return svg(`<rect x="5" y="9" width="30" height="22" rx="2" fill="#f4f1e9" stroke="${c}" stroke-width="1.6"/><path d="M8 26c4-6 8-6 12 0M21 13h10M21 17h10M21 21h7" stroke="${c}" stroke-width="1.6" fill="none"/><rect x="28" y="12" width="4" height="5" fill="#F2C06B"/>`);
    case 'fish': return svg(`<path d="M6 20c5-8 15-9 22-2l6-5v14l-6-5c-7 7-17 6-22-2Z" fill="${c}" stroke="#10151D" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="18.5" r="1.6" fill="#10151D"/><path d="M17 16c1.5 2 1.5 6 0 8" stroke="rgba(0,0,0,.3)" stroke-width="1.4" fill="none"/>`);
    case 'boot': return svg(`<path d="M12 6h9v14l9 3c3 1 3 6 0 7H10Z" fill="${c}" stroke="#10151D" stroke-width="1.2" stroke-linejoin="round"/><path d="M10 30h22" stroke="#3a2e24" stroke-width="2.5"/>`);
    case 'bottle': return svg(`<path d="M17 5h6v6l3 4v18a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V15l3-4Z" fill="${c}" stroke="#2c7f6b" stroke-width="1.2" opacity=".9"/><rect x="16.5" y="3" width="7" height="3" fill="#a0714f"/><rect x="16" y="18" width="8" height="10" rx="1" fill="#f4f1e9"/>`);
    case 'suit': return svg(`<circle cx="20" cy="17" r="12" fill="${c}" stroke="#9aa1ab" stroke-width="1.6"/><path d="M11 15a9 7 0 0 1 18 0v3a9 6 0 0 1-18 0Z" fill="#d9a441"/><rect x="12" y="28" width="16" height="7" rx="2" fill="#9aa1ab"/>`);
    case 'ticket': return svg(`<path d="M5 12h30v5a3 3 0 0 0 0 6v5H5v-5a3 3 0 0 0 0-6Z" fill="${c}" stroke="#a5781f" stroke-width="1.2"/><path d="M14 12v16" stroke="#a5781f" stroke-dasharray="2 2"/><path d="M24 16l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4Z" fill="#fff"/>`);
  }
  return svg(`<circle cx="20" cy="20" r="12" fill="${c}"/>`);
}

export function createBackpack({ store }) {
  const KEY = 'vt-backpack';
  const save = Object.assign({ items: {}, spent: 0, bonus: 0, photos: [], once: [], donations: [], thanks: [], goal: { level: 0, raised: 0, given: 0 } }, store.get(KEY, {}));
  const persist = () => { try { store.set(KEY, save); } catch { save.photos.splice(0, Math.max(1, save.photos.length - 3)); store.set(KEY, save); } };

  function add(id, n = 1) { if (!ITEMS[id]) return false; save.items[id] = (save.items[id] || 0) + n; persist(); return true; }
  function addOnce(key, id) { if (save.once.includes(key)) return false; save.once.push(key); return add(id); }
  const count = id => save.items[id] || 0;
  const randomPlush = () => PLUSHIES[Math.floor(Math.random() * PLUSHIES.length)];

  // coins come from what you do: 1 per vibe collected, 10 per finished quest, 5 per island found
  const coins = status => Math.max(0, status.vibes + 10 * status.quests.filter(q => q.done).length + 5 * status.discovered + (save.bonus || 0) - save.spent);
  const earn = n => { save.bonus = (save.bonus || 0) + n; persist(); };
  function sell(id) { const it = ITEMS[id]; if (!it?.value || !count(id)) return 0; save.items[id]--; if (!save.items[id]) delete save.items[id]; save.bonus = (save.bonus || 0) + it.value; persist(); return it.value; }
  // Support a room: coins with an optional note; the owner sends a thank-you
  function donate(room, amount, note, status) {
    if (!(amount > 0) || coins(status) < amount) return null;
    save.spent += amount;
    const d = { room: room.id, name: room.name, owner: room.owner || room.name, amount, note: String(note || '').slice(0, 80), at: Date.now() };
    save.donations.unshift(d); save.donations = save.donations.slice(0, 60);
    const thanks = { from: d.owner, room: room.name, text: `Thank you for the ${amount} coins${d.note ? ' and your note' : ''}! It really helps ${room.name} keep building.`, at: Date.now() };
    save.thanks.unshift(thanks); save.thanks = save.thanks.slice(0, 30);
    persist(); return thanks;
  }
  const supporters = roomId => {   // your support for a room, newest first
    const mine = save.donations.filter(d => d.room === roomId);
    return { total: mine.reduce((a, d) => a + d.amount, 0), list: mine };
  };
  const goal = () => { const [name, target] = GOALS[Math.min(save.goal.level, GOALS.length - 1)]; return { name, target, raised: save.goal.raised, level: save.goal.level, given: save.goal.given }; };
  function addToGoal(n, status) {   // returns 'done' when the goal is reached
    if (coins(status) < n) return null;
    save.spent += n; save.goal.raised += n; save.goal.given += n;
    save.donations.unshift({ room: 'goal', name: 'Community goal: ' + goal().name, amount: n, note: '', at: Date.now() });
    let done = null;
    if (save.goal.raised >= goal().target) { done = goal().name; save.goal.raised -= goal().target; save.goal.level++; }
    persist(); return done || 'ok';
  }
  function spend(n, status) { if (coins(status) < n) return false; save.spent += n; persist(); return true; }

  function addPhoto(sourceCanvas) {   // keep a small JPEG of the last 8 snapshots
    try {
      const w = 320, h = Math.round(320 * sourceCanvas.height / sourceCanvas.width), c = document.createElement('canvas');
      c.width = w; c.height = h; c.getContext('2d').drawImage(sourceCanvas, 0, 0, w, h);
      save.photos.push({ at: Date.now(), src: c.toDataURL('image/jpeg', 0.72) });
      if (save.photos.length > 8) save.photos.shift();
      persist(); return true;
    } catch { return false; }
  }

  // ---- the backpack you wear: built in the character's own units and hung on the torso bone
  let worn = null;
  function attach(obj, toonify) {
    if (worn) worn.removeFromParent();
    const torso = obj.getObjectByName('torso');
    const g = new THREE.Group();
    const cloth = new THREE.MeshStandardMaterial({ color: '#2f9c95', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#23766f', roughness: 0.9 });
    const strap = new THREE.MeshStandardMaterial({ color: '#1d2b36', roughness: 0.8 });
    const goldM = new THREE.MeshStandardMaterial({ color: '#F2C06B', emissive: '#5a3c08', emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.3 });
    const box = (w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    box(0.22, 0.18, 0.1, 0.03, cloth, 0, 0.085, -0.178);          // main bag against the back
    box(0.215, 0.05, 0.112, 0.022, dark, 0, 0.166, -0.178);       // top flap
    box(0.15, 0.085, 0.045, 0.02, dark, 0, 0.05, -0.245);         // front pocket
    box(0.03, 0.12, 0.05, 0.012, dark, -0.118, 0.07, -0.178);     // side pockets
    box(0.03, 0.12, 0.05, 0.012, dark, 0.118, 0.07, -0.178);
    for (const x of [-0.072, 0.072]) {                             // shoulder straps over the top to the chest
      box(0.032, 0.014, 0.29, 0.006, strap, x, 0.172, -0.005);
      box(0.032, 0.13, 0.014, 0.006, strap, x, 0.105, 0.14);
    }
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), goldM); badge.scale.set(1, 1.3, 0.35); badge.position.set(0, 0.055, -0.27); g.add(badge);
    if (torso) torso.add(g); else { g.position.y = 0.176; obj.add(g); }   // a character without bones: same offset as the torso
    toonify?.(g);
    worn = g; return g;
  }
  const setWorn = on => { if (worn) worn.visible = on; save.hide = !on; persist(); };

  // ---- the phone app
  function render(b, { status, tickets, roomNames, use }) {
    const s = status();
    let tab = 'items';
    b.innerHTML = `<style>
      .bp-wallet { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:10px; }
      .bp-wallet div { background:#1a212b; border-radius:12px; padding:7px 8px; text-align:center; }
      .bp-wallet b { display:block; font-size:22px; line-height:1; } .bp-wallet small { color:#9aa4ae; font-size:12px; }
      .bp-tabs { display:flex; gap:4px; margin-bottom:10px; } .bp-tabs button { flex:1; padding:6px 0; border-radius:10px; font-size:13px; background:#1a212b; color:#cfd5db; box-shadow:none; }
      .bp-tabs button.on { background:#2f9c95; color:#fff; }
      .bp-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
      .bp-cell { background:#1a212b; border-radius:12px; padding:8px 4px 6px; text-align:center; position:relative; cursor:pointer; }
      .bp-cell svg { width:40px; height:40px; display:block; margin:0 auto 2px; } .bp-cell span { font-size:12px; line-height:1.1; display:block; color:#dfe4e8; }
      .bp-cell em { position:absolute; top:4px; right:6px; font-style:normal; font-size:12px; color:#F2C06B; }
      .bp-cell.off { opacity:.35; } .bp-empty { color:#9aa4ae; font-size:14px; padding:14px 4px; text-align:center; }
      .bp-about { background:#232c38; border-radius:12px; padding:8px 10px; margin-top:8px; font-size:13.5px; min-height:20px; color:#dfe4e8; }
      .bp-stamp { width:44px; height:44px; border-radius:50%; margin:0 auto 3px; display:grid; place-items:center; font-size:20px; color:#fff; border:2px dashed rgba(255,255,255,.6); }
      .bp-photo { border-radius:10px; overflow:hidden; cursor:pointer; } .bp-photo img { width:100%; display:block; }
    </style>
    <div class="bp-wallet"><div><b>${coins(s)}</b><small>coins</small></div><div><b>${tickets()}</b><small>tickets</small></div><div><b>${s.vibes}</b><small>vibes</small></div></div>
    <div class="bp-tabs"><button data-t="items">Items</button><button data-t="stamps">Stamps</button><button data-t="badges">Badges</button><button data-t="photos">Photos</button><button data-t="history">History</button></div>
    <div id="bpPane"></div><div class="bp-about" id="bpAbout">Tap anything to read about it.</div>`;
    const pane = b.querySelector('#bpPane'), about = b.querySelector('#bpAbout');
    const say = t => { about.textContent = t; };
    function draw() {
      b.querySelectorAll('.bp-tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === tab));
      if (tab === 'items') {
        const ids = Object.keys(ITEMS).filter(id => count(id));
        pane.innerHTML = ids.length ? `<div class="bp-grid">${ids.map(id => `<div class="bp-cell" data-id="${id}">${count(id) > 1 ? `<em>×${count(id)}</em>` : ''}${itemIcon(id)}<span>${esc(ITEMS[id].name)}</span></div>`).join('')}</div>`
          : '<div class="bp-empty">Empty for now. Win a plush at the claw machine, trade tickets at the prize counter, or finish a Vibe-Cola.</div>';
        pane.querySelectorAll('[data-id]').forEach(c => c.onclick = () => {
          const it = ITEMS[c.dataset.id]; say(`${it.name} · ${it.about}`);
          if (it.sell && count(c.dataset.id)) { const sb = document.createElement('button'); sb.textContent = it.sell; sb.style.cssText = 'display:block;margin-top:8px;width:100%;padding:8px;border-radius:10px;background:#d9a440;color:#1a1408';
            sb.onclick = () => { const got = sell(c.dataset.id); if (got) { draw(); b.querySelector('.bp-wallet b').textContent = coins(status()); say(`Sold for ${got} coins.`); } }; about.appendChild(sb); }
          if (it.use && use) { const btn = document.createElement('button'); btn.textContent = it.use; btn.style.cssText = 'display:block;margin-top:8px;width:100%;padding:8px;border-radius:10px;background:#2f9c95;color:#fff'; btn.onclick = () => use(c.dataset.id); about.appendChild(btn); }
        });
        say(ids.length ? 'Tap anything to read about it.' : 'Coins: 1 per vibe, 5 per island found, 10 per quest. Spend them on wishes at the fountain.');
      } else if (tab === 'stamps') {
        const names = roomNames(), found = new Set(s.discoveredIds || []);
        pane.innerHTML = `<div class="bp-grid">${names.map(r => `<div class="bp-cell ${found.has(r.id) ? '' : 'off'}" data-n="${esc(r.name)}" data-f="${found.has(r.id) ? 1 : 0}"><div class="bp-stamp" style="background:${found.has(r.id) ? r.color : 'transparent'}">${esc((r.name[0] || '?').toUpperCase())}</div><span>${esc(r.name)}</span></div>`).join('')}</div>`;
        pane.querySelectorAll('[data-n]').forEach(c => c.onclick = () => say(c.dataset.f === '1' ? `${c.dataset.n}: stamped. You found this island.` : `${c.dataset.n}: not found yet. Walk onto the island to get its stamp.`));
        say(`${names.filter(r => found.has(r.id)).length} of ${names.length} islands stamped.`);
      } else if (tab === 'badges') {
        pane.innerHTML = `<div class="bp-grid">${s.quests.map(q => `<div class="bp-cell ${q.done ? '' : 'off'}" data-q="${esc(q.text)}" data-d="${q.done ? 1 : 0}"><svg viewBox="0 0 40 40"><path d="M20 4 34 12v16L20 36 6 28V12Z" fill="${q.done ? '#2f9c95' : '#3a404c'}" stroke="${q.done ? '#F2C06B' : '#59606c'}" stroke-width="2"/>${q.done ? '<path d="m14 20 4 4 8-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : `<text x="20" y="24" text-anchor="middle" font-size="10" fill="#9aa4ae">${q.progress}/${q.goal}</text>`}</svg><span>${esc(q.text.split(' ').slice(0, 3).join(' '))}</span></div>`).join('')}</div>`;
        pane.querySelectorAll('[data-q]').forEach(c => c.onclick = () => say(`${c.dataset.q}${c.dataset.d === '1' ? ' · done' : ''}`));
        say(`${s.quests.filter(q => q.done).length} of ${s.quests.length} badges.`);
      } else if (tab === 'history') {
        const rows = [...save.donations.map(d => ({ at: d.at, html: `<b>−${d.amount} coins</b> · ${esc(d.name)}${d.note ? `<br><small>"${esc(d.note)}"</small>` : ''}` })),
          ...save.thanks.map(t => ({ at: t.at, html: `<b>${esc(t.from)}</b> says thanks<br><small>${esc(t.text)}</small>` }))].sort((a, b) => b.at - a.at).slice(0, 30);
        pane.innerHTML = rows.length ? `<div style="display:grid;gap:6px">${rows.map(r => `<div class="bp-cell" style="text-align:left;padding:8px 10px;cursor:default"><span style="font-size:13px">${r.html}</span><small style="color:#9aa4ae">${new Date(r.at).toLocaleString()}</small></div>`).join('')}</div>`
          : '<div class="bp-empty">No donations yet. Open a project profile and press Support, or add coins to the community goal by the Tribe Center board.</div>';
        say(`You gave ${save.donations.reduce((a, d) => a + d.amount, 0)} coins in total.`);
      } else {
        pane.innerHTML = save.photos.length ? `<div class="bp-grid" style="grid-template-columns:1fr 1fr">${save.photos.slice().reverse().map((p, i) => `<div class="bp-photo" data-i="${save.photos.length - 1 - i}"><img src="${p.src}" alt="Snapshot"></div>`).join('')}</div>`
          : '<div class="bp-empty">No photos yet. Use the Camera app or the Snapshot button.</div>';
        pane.querySelectorAll('[data-i]').forEach(c => c.onclick = () => { const p = save.photos[+c.dataset.i]; const a = document.createElement('a'); a.download = 'vibe-tribe-photo.jpg'; a.href = p.src; a.click(); say('Saved to your downloads.'); });
        say(save.photos.length ? 'Tap a photo to download it.' : '');
      }
    }
    b.querySelectorAll('.bp-tabs button').forEach(x => x.onclick = () => { tab = x.dataset.t; draw(); });
    draw();
  }

  return { add, addOnce, count, randomPlush, coins, spend, earn, sell, donate, supporters, goal, addToGoal, addPhoto, attach, setWorn, render, get worn() { return worn; }, get hidden() { return !!save.hide; }, items: () => ({ ...save.items }), photos: () => save.photos.length };
}
