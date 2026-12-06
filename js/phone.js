// The in-game phone (P): Map, Islands, Games, Quests, Travel, News, Camera, Settings.
// The world passes in getters and actions; the phone only draws and calls back.
const ICONS = {
  radio: '<path d="M6 9h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm2.5 2.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm6.5 1v1.5h3V12.5Zm0 3v1.5h3V15.5ZM7 8l9-4 .6 1.3L10 8Z"/>',
  life: '<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10Zm-3.6-9h2.2l1-2 1.6 4 1-2h1.4v1.3h-.6l-1.9 3.6-1.5-3.8-.4.9H8.4Z"/>',
  backpack: '<path d="M9 4.5a3 3 0 0 1 6 0V6h1.5A3.5 3.5 0 0 1 20 9.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9.5A3.5 3.5 0 0 1 7.5 6H9Zm1.6 1.5h2.8V4.5a1.4 1.4 0 0 0-2.8 0ZM8 13v4h8v-4Zm1.5 1.4h5v1.2h-5Z"/>',
  map: '<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/>',
  islands: '<path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/>',
  games: '<path d="M7 7h10a5 5 0 0 1 0 10c-1.6 0-2.4-1-3-2h-4c-.6 1-1.4 2-3 2A5 5 0 0 1 7 7Zm0 3v2H5v2h2v2h2v-2h2v-2H9v-2Zm9 1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm2.5-2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/>',
  quests: '<path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8Z"/>',
  travel: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5Z"/>',
  news: '<path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Zm7-6V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"/>',
  camera: '<path d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4Zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z"/>',
  settings: '<path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/>',
};
const APPS = [
  ['map', 'Map', '#2fb6a3'], ['islands', 'Islands', '#F2C06B'], ['games', 'Games', '#ff4fa3'], ['quests', 'Quests', '#35b46b'],
  ['backpack', 'Backpack', '#a0714f'], ['life', 'Life', '#e9784a'], ['radio', 'Tribe FM', '#8a6cf0'], ['travel', 'Travel', '#4f8fe6'], ['news', 'News', '#e9784a'], ['camera', 'Camera', '#6b7280'], ['settings', 'Settings', '#3a404c'],
];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createPhone(api) {
  const css = document.createElement('style');
  css.textContent = `
  #phone { position:fixed; right:22px; bottom:22px; width:300px; height:580px; max-height:calc(100vh - 90px); border-radius:38px; background:#0e0f14; padding:12px;
    box-shadow:0 18px 50px rgba(0,0,0,.45), inset 0 0 0 2px #2b2f3a; transform:translateY(120%); transition:transform .35s cubic-bezier(.2,.9,.3,1.1); z-index:11;
    font-family:'Patrick Hand', system-ui, sans-serif; color:#F4F1E9; user-select:none; touch-action:pan-y; }
  #phone.on { transform:none; }
  #phone .scr { position:relative; width:100%; height:100%; border-radius:28px; overflow:hidden; background:linear-gradient(160deg,#2fb6a3 0%,#4f3d8f 55%,#1c1a33 100%); }
  #phone .notch { position:absolute; top:6px; left:50%; transform:translateX(-50%); width:92px; height:22px; border-radius:12px; background:#0e0f14; z-index:3; }
  #phone .status { display:flex; justify-content:space-between; padding:8px 18px 0; font-size:14px; height:30px; position:relative; z-index:2; }
  #phone .home { display:grid; grid-template-columns:repeat(4,1fr); gap:16px 6px; padding:22px 14px; }
  #phone .app { display:grid; justify-items:center; gap:4px; cursor:pointer; font-size:13.5px; }
  #phone .app i { width:52px; height:52px; border-radius:14px; display:grid; place-items:center; box-shadow:0 3px 0 rgba(0,0,0,.25); }
  #phone .app svg { width:28px; height:28px; fill:#fff; }
  #phone .greet { padding:10px 18px 0; } #phone .greet b { font-size:30px; display:block; line-height:1.05; } #phone .greet span { color:#d9e7ea; font-size:15px; }
  #phone .dock { position:absolute; left:14px; right:14px; bottom:14px; display:flex; justify-content:space-between; background:rgba(255,255,255,.14); border-radius:20px; padding:8px 10px; }
  #phone .view { position:absolute; inset:30px 0 0; background:#141722; display:none; flex-direction:column; }
  #phone .view.on { display:flex; }
  #phone .head { display:flex; align-items:center; gap:8px; padding:10px 14px; border-bottom:1px solid rgba(244,241,233,.1); font-size:20px; }
  #phone .head button { background:none; border:0; color:#F2C06B; font:inherit; font-size:17px; cursor:pointer; padding:0 6px 0 0; }
  #phone .body { flex:1; overflow:auto; padding:10px 12px 16px; display:grid; gap:8px; align-content:start; font-size:16px; }
  #phone .row { display:flex; align-items:center; gap:10px; background:#1d2231; border-radius:12px; padding:9px 11px; cursor:pointer; }
  #phone .row small { display:block; color:#9aa4ae; font-size:13px; line-height:1.15; }
  #phone .dot { width:12px; height:12px; border-radius:4px; flex:none; }
  #phone .row .r { margin-left:auto; color:#9aa4ae; font-size:13px; }
  #phone input { font:inherit; font-size:16px; width:100%; padding:8px 10px; border-radius:10px; border:1px solid rgba(244,241,233,.15); background:#0f121a; color:#F4F1E9; }
  #phone .bar { height:8px; background:#263040; border-radius:4px; overflow:hidden; } #phone .bar i { display:block; height:100%; background:linear-gradient(90deg,#72C6BD,#F2C06B); }
  #phone .view.full .body { padding:0; display:block; position:relative; overflow:hidden; }
  #phone .gmap { position:absolute; inset:0; touch-action:none; cursor:grab; }
  #phone .gmap canvas { width:100%; height:100%; display:block; }
  #phone .gsearch { position:absolute; top:8px; left:8px; right:8px; display:flex; gap:6px; z-index:2; }
  #phone .gsearch input { flex:1; border-radius:22px; padding:8px 14px; background:#fff; color:#202124; border:0; box-shadow:0 2px 6px rgba(0,0,0,.3); font-family:system-ui, sans-serif; font-size:14px; }
  #phone .gresults { position:absolute; top:48px; left:8px; right:8px; background:#fff; color:#202124; border-radius:12px; box-shadow:0 4px 12px rgba(0,0,0,.3); z-index:3; max-height:55%; overflow:auto; font-family:system-ui, sans-serif; font-size:14px; }
  #phone .gresults div { padding:9px 12px; border-bottom:1px solid #eee; cursor:pointer; } #phone .gresults small { color:#70757a; display:block; }
  #phone .gbtns { position:absolute; right:8px; bottom:12px; display:grid; gap:8px; z-index:2; }
  #phone .gbtns button { width:40px; height:40px; border-radius:50%; border:0; background:#fff; color:#202124; font:600 20px system-ui; box-shadow:0 2px 6px rgba(0,0,0,.3); cursor:pointer; display:grid; place-items:center; }
  #phone .gcard { position:absolute; left:8px; right:8px; bottom:8px; background:#fff; color:#202124; border-radius:16px; padding:12px 14px; box-shadow:0 -2px 12px rgba(0,0,0,.3); z-index:4; font-family:system-ui, sans-serif; display:none; }
  #phone .gcard b { font-size:17px; display:block; } #phone .gcard small { color:#70757a; display:block; margin:2px 0 8px; font-size:13px; }
  #phone .gcard .acts { display:flex; gap:8px; } #phone .gcard button { flex:1; border-radius:18px; padding:8px; font:600 14px system-ui; cursor:pointer; border:1px solid #dadce0; background:#fff; color:#1a73e8; }
  #phone .gcard button.pri { background:#1a73e8; color:#fff; border-color:#1a73e8; }
  #phone .btn { background:#F2C06B; color:#1a1408; border:0; border-radius:10px; padding:9px; font:inherit; font-size:17px; cursor:pointer; }
  #phone .home-bar { position:absolute; bottom:5px; left:50%; transform:translateX(-50%); width:110px; height:5px; border-radius:3px; background:rgba(255,255,255,.55); cursor:pointer; z-index:4; }
  @media (max-width:640px){ #phone { right:50%; transform:translate(50%,120%); width:min(300px,calc(100vw - 24px)); bottom:12px; } #phone.on { transform:translate(50%,0); } }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'phone';
  const icon = id => `<svg viewBox="0 0 24 24">${ICONS[id]}</svg>`;
  el.innerHTML = `<div class="scr"><div class="notch"></div><div class="status"><span id="phTime"></span><span>▮▮▮ 92%</span></div>
    <div class="greet"><b>Vibe Tribe</b><span id="phGreet"></span></div>
    <div class="home">${APPS.slice(0, 9).map(([id, n, c]) => `<div class="app" data-app="${id}"><i style="background:${c}">${icon(id)}</i>${n}</div>`).join('')}</div>
    <div class="dock">${APPS.slice(9).concat([['map', 'Map', '#2fb6a3'], ['games', 'Games', '#ff4fa3']]).map(([id, n, c]) => `<div class="app" data-app="${id}"><i style="background:${c}">${icon(id)}</i></div>`).join('')}</div>
    <div class="view" id="phView"><div class="head"><button id="phBack">‹ Home</button><span id="phTitle"></span></div><div class="body" id="phBody"></div></div>
    <div class="home-bar" id="phHome"></div></div>`;
  document.body.appendChild(el);
  const $ = id => el.querySelector('#' + id);
  let open = false, current = null, timer = 0;

  function clock() { const d = new Date(); $('phTime').textContent = d.toTimeString().slice(0, 5); $('phGreet').textContent = api.greeting(); }
  function toggle(force) {
    open = force ?? !open; el.classList.toggle('on', open);
    if (open) { clock(); clearInterval(timer); timer = setInterval(() => { clock(); if (current === 'map') drawMap(); }, 1000); api.sfx?.click(); }
    else { clearInterval(timer); home(); }
    api.onToggle?.(open);
  }
  function home() { current = null; gm = null; $('phView').classList.remove('on', 'full'); }
  function show(app) {
    current = app; api.sfx?.click();
    $('phTitle').textContent = APPS.find(a => a[0] === app)[1]; $('phView').classList.add('on');
    const b = $('phBody'); b.innerHTML = ''; $('phView').classList.remove('full'); gm = null;
    VIEWS[app](b);
  }
  el.addEventListener('click', e => { const a = e.target.closest('[data-app]'); if (a) show(a.dataset.app); });
  $('phBack').onclick = home; $('phHome').onclick = home;
  const row = (b, html, onClick) => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = html; if (onClick) d.onclick = onClick; b.appendChild(d); return d; };
  const go = fn => () => { toggle(false); fn(); };

  // ---- the map: a pan/zoom map in the style of a phone maps app
  let gm = null;   // { cv, cx, cz, scale, follow, sel, hits }
  function drawMap() {
    if (!gm) return;
    const { cv } = gm, dpr = Math.min(3, window.devicePixelRatio || 1), Wc = cv.clientWidth, Hc = cv.clientHeight;
    if (!Wc || !Hc) return;
    if (cv.width !== Math.round(Wc * dpr)) { cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pl = api.player(), w = api.world();
    if (gm.follow) { gm.cx = pl.x; gm.cz = pl.z; }
    const S = gm.scale, m = (wx, wz) => [Wc / 2 + (wx - gm.cx) * S, Hc / 2 + (wz - gm.cz) * S];
    // water + far shore
    // the world is a disc floating in space: space, the outer sea to the rim, the far bank as a ring
    const [sx, sz] = m(w.PC.x, w.PC.z);
    x.fillStyle = w.rim ? '#2b2147' : '#aadaff'; x.fillRect(0, 0, Wc, Hc);
    if (w.rim) { x.fillStyle = '#aadaff'; x.beginPath(); x.arc(sx, sz, w.rim * S, 0, Math.PI * 2); x.fill(); }
    x.save(); x.beginPath(); if (w.bank) x.arc(sx, sz, w.bank * S, 0, Math.PI * 2); else x.rect(0, 0, Wc, Hc); x.arc(sx, sz, w.shore * S, 0, Math.PI * 2, true); x.fillStyle = '#e8eedd'; x.fill('evenodd'); x.restore();
    if (w.bank) { x.strokeStyle = '#f6e7b8'; x.lineWidth = Math.max(1, 4 * S); x.beginPath(); x.arc(sx, sz, w.bank * S, 0, 7); x.stroke(); }
    x.strokeStyle = '#f6e7b8'; x.lineWidth = Math.max(1, 4 * S); x.beginPath(); x.arc(sx, sz, w.shore * S, 0, 7); x.stroke();
    // bridges as roads
    for (const l of api.bridges()) {
      const [a1, b1] = m(l.from.x, l.from.z), [a2, b2] = m(l.to.x, l.to.z);
      x.lineCap = 'round'; x.strokeStyle = '#c9c2b0'; x.lineWidth = Math.max(3, 5 * S); x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke();
      x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(2, 3.6 * S); x.stroke();
    }
    // open spots
    for (const o of w.open) { const [a1, b1] = m(o.x, o.z); x.setLineDash([4, 4]); x.strokeStyle = '#7aa7c7'; x.lineWidth = 1.2; x.beginPath(); x.arc(a1, b1, 12.5 * S, 0, 7); x.stroke(); x.setLineDash([]); }
    // islands
    const isl = api.islands();
    for (const i of isl) {
      const [a1, b1] = m(i.x, i.z);
      x.fillStyle = i.id === 'tribe-center' ? '#cfe8b2' : '#c5e3a6'; x.strokeStyle = '#a9cf86'; x.lineWidth = 1.5;
      x.beginPath(); x.arc(a1, b1, i.r * S, 0, 7); x.fill(); x.stroke();
      if (i.id !== 'tribe-center' && S > 1.2) { x.fillStyle = '#ffffff'; x.globalAlpha = 0.85; x.fillRect(a1 - 7 * S, b1 - 7 * S, 14 * S, 14 * S); x.globalAlpha = 1; }
    }
    { const [a1, b1] = m(w.PC.x, w.PC.z); x.strokeStyle = '#efe3c8'; x.lineWidth = Math.max(2, 4 * S); x.beginPath(); x.arc(a1, b1, 20.6 * S, 0, 7); x.stroke(); }
    // pins
    gm.hits = [];
    const pin = (wx, wz, color, glyph, label, hit) => {
      const [a1, b1] = m(wx, wz); if (a1 < -40 || a1 > Wc + 40 || b1 < -40 || b1 > Hc + 40) return;
      const sel = gm.sel && gm.sel.key === hit.key, r = sel ? 13 : 10;
      x.save(); x.translate(a1, b1 - (sel ? 6 : 0));
      x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 2, r * 0.6, r * 0.25, 0, 0, 7); x.fill();
      x.fillStyle = color; x.strokeStyle = '#ffffff'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-r * 1.2, -r * 1.3, -r, -r * 2.6, 0, -r * 2.6); x.bezierCurveTo(r, -r * 2.6, r * 1.2, -r * 1.3, 0, 0); x.fill(); x.stroke();
      x.fillStyle = '#ffffff'; x.font = `700 ${sel ? 12 : 10}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, 0, -r * 1.65);
      x.restore();
      if (label && (S > 0.9 || sel)) {
        x.font = '600 12px system-ui'; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round';
        x.strokeStyle = '#ffffff'; x.lineWidth = 3.5; x.strokeText(label, a1, b1 + 4); x.fillStyle = '#202124'; x.fillText(label, a1, b1 + 4);
      }
      gm.hits.push({ ...hit, x: a1, y: b1 - 14 });
    };
    pin(w.PC.x, w.PC.z, '#e3a72f', 'TC', 'Tribe Center', { key: 'center', kind: 'place', id: 'center', name: 'Tribe Center', sub: 'The plaza and the gold arch' });
    for (const r of api.rooms()) { const i = isl.find(j => j.id === r.id); if (i) pin(i.x, i.z, r.color, (r.name[0] || '?').toUpperCase(), r.name, { key: r.id, kind: 'room', id: r.id, name: r.name, sub: r.tagline, votes: r.net }); }
    for (const p of api.places()) pin(p.x, p.z, p.color, p.short, p.name, { key: p.id, kind: 'place', id: p.id, name: p.name, sub: p.id === 'hq' ? 'Server campus' : 'Neon games hall' });
    // you: blue dot with a heading cone
    const [px, pz] = m(pl.x, pl.z), hd = api.heading();
    x.fillStyle = 'rgba(66,133,244,.18)'; x.beginPath(); x.arc(px, pz, 22, 0, 7); x.fill();
    x.save(); x.translate(px, pz); x.rotate(hd); const g = x.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, 'rgba(66,133,244,.55)'); g.addColorStop(1, 'rgba(66,133,244,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 34, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); x.closePath(); x.fill(); x.restore();
    x.fillStyle = '#4285f4'; x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.arc(px, pz, 7, 0, 7); x.fill(); x.stroke();
    // scale bar
    const meters = [10, 25, 50, 100, 200, 500].find(v => v * S > 50) || 500;
    x.fillStyle = '#ffffff'; x.globalAlpha = 0.8; x.fillRect(8, Hc - 26, meters * S + 10, 18); x.globalAlpha = 1;
    x.strokeStyle = '#202124'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(13, Hc - 12); x.lineTo(13 + meters * S, Hc - 12); x.stroke();
    x.fillStyle = '#202124'; x.font = '10px system-ui'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(meters + ' m', 15, Hc - 15);
  }
  function mapCard(h) {
    gm.sel = h; const c = gm.card;
    if (!h) { c.style.display = 'none'; drawMap(); return; }
    c.innerHTML = `<b>${esc(h.name)}</b><small>${esc(h.sub || '')}${h.votes != null ? ` · ${h.votes} votes` : ''}</small><div class="acts"><button class="pri" data-a="go">Go</button>${h.kind === 'room' ? '<button data-a="profile">Profile</button>' : ''}<button data-a="x">✕</button></div>`;
    c.style.display = 'block';
    c.querySelector('[data-a=go]').onclick = () => { toggle(false); h.kind === 'room' ? api.travel(h.id) : api.goPlace(h.id); };
    c.querySelector('[data-a=profile]')?.addEventListener('click', () => { toggle(false); api.visit(h.id); });
    c.querySelector('[data-a=x]').onclick = () => mapCard(null);
    drawMap();
  }
  const VIEWS = {
    map(b) {
      $('phView').classList.add('full');
      b.innerHTML = `<div class="gmap"><canvas></canvas></div>
        <div class="gsearch"><input placeholder="Search islands and places"></div><div class="gresults" style="display:none"></div>
        <div class="gbtns"><button data-z="in">+</button><button data-z="out">−</button><button data-z="me" title="Centre on me">◎</button></div><div class="gcard"></div>`;
      const cv = b.querySelector('canvas'), wrap = b.querySelector('.gmap');
      gm = { cv, cx: 0, cz: 0, scale: 1.4, follow: true, sel: null, hits: [], card: b.querySelector('.gcard') };
      const zoom = (f, ax, ay) => {   // zoom around a screen point
        const r = cv.getBoundingClientRect(), px = ax ?? r.width / 2, py = ay ?? r.height / 2;
        const wx = gm.cx + (px - r.width / 2) / gm.scale, wz = gm.cz + (py - r.height / 2) / gm.scale;
        gm.scale = Math.min(8, Math.max(0.25, gm.scale * f));
        gm.cx = wx - (px - r.width / 2) / gm.scale; gm.cz = wz - (py - r.height / 2) / gm.scale; drawMap();
      };
      b.querySelector('[data-z=in]').onclick = () => { gm.follow = false; zoom(1.5); };
      b.querySelector('[data-z=out]').onclick = () => { gm.follow = false; zoom(1 / 1.5); };
      b.querySelector('[data-z=me]').onclick = () => { gm.follow = true; gm.scale = Math.max(gm.scale, 1.4); drawMap(); };
      const ptrs = new Map(); let moved = 0, pinch = 0;
      wrap.addEventListener('pointerdown', e => { wrap.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
        if (ptrs.size === 2) { const [p1, p2] = [...ptrs.values()]; pinch = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); } });
      wrap.addEventListener('pointermove', e => {
        if (!ptrs.has(e.pointerId)) return;
        const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptrs.size === 2) { const [p1, p2] = [...ptrs.values()], d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); if (pinch) { gm.follow = false; const r = cv.getBoundingClientRect(); zoom(d / pinch, (p1[0] + p2[0]) / 2 - r.left, (p1[1] + p2[1]) / 2 - r.top); } pinch = d; moved = 99; return; }
        const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 4) { gm.follow = false; gm.cx -= dx / gm.scale; gm.cz -= dy / gm.scale; drawMap(); }
      });
      wrap.addEventListener('pointerup', e => {
        ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0;
        if (moved > 4) return;
        const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        const h = gm.hits.map(h => [h, Math.hypot(h.x - px, h.y - py)]).filter(([, d]) => d < 22).sort((p, q) => p[1] - q[1])[0];
        mapCard(h ? h[0] : null);
      });
      wrap.addEventListener('wheel', e => { e.preventDefault(); gm.follow = false; const r = cv.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1 / 1.15 : 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      // search: islands + places; picking one centres the map on it and opens its card
      const inp = b.querySelector('.gsearch input'), res = b.querySelector('.gresults');
      inp.oninput = () => {
        const q = inp.value.trim().toLowerCase(); if (!q) { res.style.display = 'none'; return; }
        const isl = api.islands();
        const items = [...api.rooms().map(r => ({ key: r.id, kind: 'room', id: r.id, name: r.name, sub: r.tagline, votes: r.net, ...isl.find(i => i.id === r.id) })),
          ...api.places().map(p => ({ key: p.id, kind: 'place', id: p.id, name: p.name, sub: p.id === 'hq' ? 'Server campus' : 'Neon games hall', x: p.x, z: p.z }))]
          .filter(i => (i.name + ' ' + (i.sub || '')).toLowerCase().includes(q)).slice(0, 8);
        res.innerHTML = items.map((i, k) => `<div data-k="${k}"><b>${esc(i.name)}</b><small>${esc(i.sub || '')}</small></div>`).join('') || '<div><small>No results</small></div>';
        res.style.display = 'block';
        res.querySelectorAll('[data-k]').forEach(d => d.onclick = () => { const i = items[+d.dataset.k]; gm.follow = false; gm.cx = i.x; gm.cz = i.z; gm.scale = Math.max(gm.scale, 1.8); res.style.display = 'none'; inp.blur(); mapCard(i); });
      };
      requestAnimationFrame(drawMap);
    },
    islands(b) {
      const inp = document.createElement('input'); inp.placeholder = 'Search islands…'; b.appendChild(inp);
      const list = document.createElement('div'); list.style.display = 'grid'; list.style.gap = '8px'; b.appendChild(list);
      const render = q => { list.innerHTML = ''; for (const r of api.rooms().filter(r => !q || [r.name, r.tagline, r.category, r.location, r.owner].join(' ').toLowerCase().includes(q.toLowerCase())))
        row(list, `<span class="dot" style="background:${r.color}"></span><div><b>${esc(r.name)}</b><small>${esc(r.tagline || '')}</small></div><span class="r">${r.net ?? ''}▲</span>`, go(() => api.visit(r.id))); };
      inp.oninput = () => render(inp.value); render('');
    },
    games(b) {
      const sc = api.scores();
      row(b, `<div><b>${api.tickets()} tickets</b><small>Play anywhere. Scores turn into tickets and XP.</small></div>`);
      for (const [k, n, d] of [['dash', 'Vibe Dash', 'Run and jump over the neon'], ['snake', 'Snake', 'Eat, grow, don’t bite yourself'], ['breakout', 'Breakout', 'Clear the wall of bricks'], ['pong', 'Pong', 'Beat the CPU to 5']])
        row(b, `<span class="dot" style="background:#ff4fa3"></span><div><b>${n}</b><small>${d}</small></div><span class="r">best ${sc[k] || 0}</span>`, go(() => api.play(k)));
      const v = document.createElement('button'); v.className = 'btn'; v.textContent = 'Go to the Vibe Arcade'; v.onclick = go(() => api.goPlace('arcade')); b.appendChild(v);
    },
    quests(b) {
      const s = api.status();
      row(b, `<div style="flex:1"><b>Level ${s.level}</b> <small>${s.xp} XP · ✦ ${s.vibes} vibes · ${s.discovered} islands found</small><div class="bar" style="margin-top:6px"><i style="width:${s.pct}%"></i></div></div>`);
      for (const q of s.quests) row(b, `<span class="dot" style="background:${q.done ? '#7cf08a' : '#4a5563'}"></span><div>${esc(q.text)}</div><span class="r">${q.done ? 'done' : `${q.progress}/${q.goal}`}</span>`);
    },
    travel(b) {
      for (const [id, n, d] of [['center', 'Tribe Center', 'The plaza and the gold arch'], ['hq', 'AI HQ', 'The server campus'], ['arcade', 'Vibe Arcade', 'Neon games hall'], ['mine', 'My room', 'Your own island']])
        row(b, `<span class="dot" style="background:#4f8fe6"></span><div><b>${n}</b><small>${d}</small></div><span class="r">›</span>`, go(() => api.goPlace(id)));
      // every other place: the gym, the club, the airport, the new islands, the space center
      for (const p of api.places?.() || []) if (!["hq", "arcade"].includes(p.id)) row(b, `<span class="dot" style="background:${p.color}"></span><div><b>${esc(p.name)}</b><small>${esc(p.short)}</small></div><span class="r">›</span>`, go(() => api.goPlace(p.id)));
    },
    news(b) {
      row(b, `<div><b>${api.online()} online now</b><small>Live updates from the islands</small></div>`);
      const mt = api.meetups?.() || [];
      if (mt.length) { row(b, '<div><b>Your meetups</b></div>'); for (const e of mt) row(b, `<span class="dot" style="background:#72C6BD"></span><div>${esc(e.title)}<small>${esc(e.when)} · ${esc(e.until)}</small></div><span class="r">›</span>`, go(() => api.visit(e.room))); }
      const fl = api.following?.() || [];
      if (fl.length) { row(b, '<div><b>Following</b></div>'); for (const r of fl) row(b, `<span class="dot" style="background:${r.color || '#F2C06B'}"></span><div>${esc(r.name)}<small>${esc(r.tagline || '')}</small></div><span class="r">›</span>`, go(() => api.visit(r.id))); }
      const f = api.feed(); if (!f.length) row(b, '<small>Nothing new yet. Votes, launches and new islands show up here.</small>');
      for (const e of f) row(b, `<span class="dot" style="background:#e9784a"></span><div>${esc(e.text)}</div>`, e.slug ? go(() => api.visit(e.slug)) : null);
    },
    camera(b) {
      row(b, '<div><b>Take a picture</b><small>Saves what the camera sees as a PNG.</small></div>');
      const s = document.createElement('button'); s.className = 'btn'; s.textContent = '📸 Snap'; s.onclick = go(() => setTimeout(api.snap, 120)); b.appendChild(s);
    },
    backpack(b) { api.backpack(b); },
    life(b) { api.life(b); },
    radio(b) {
      const on = api.radioPlaying();
      row(b, `<div><b>Tribe FM</b><small>${on ? 'On air: ' + esc(api.radioStations().find(s => s.key === on)?.name || '') : 'Music made live in your browser'}</small></div>`);
      for (const s of api.radioStations()) row(b, `<span class="dot" style="background:${s.key === on ? '#72C6BD' : '#4a5563'}"></span><div>${esc(s.name)}<small>${s.bpm} bpm</small></div><span class="r">${s.key === on ? 'playing' : 'play'}</span>`, () => { api.radioPlay(s.key); show('radio'); });
      if (on) row(b, '<div><b>Stop the radio</b><small>The world music comes back</small></div><span class="r">■</span>', () => { api.radioStop(); show('radio'); });
    },
    settings(b) {
      const st = api.settings();
      row(b, `<div><b>Account</b><small>${esc(st.account || '')}</small></div><span class="r">›</span>`, go(api.account));
      row(b, `<div><b>Sound & music</b><small>${st.sound ? 'On' : 'Off'}</small></div><span class="r">tap</span>`, () => { api.toggleSound(); show('settings'); });
      row(b, `<div><b>Day / night</b><small>${st.night ? 'Night' : 'Day'}</small></div><span class="r">tap</span>`, () => { api.toggleNight(); show('settings'); });
      row(b, '<div><b>My look</b><small>Character and outfit colour</small></div><span class="r">›</span>', go(api.avatar));
      row(b, '<div><b>My room</b><small>Build your island with an agent</small></div><span class="r">›</span>', go(api.myRoom));
    },
  };
  const openApp = app => { if (!open) toggle(true); show(app); };
  return { toggle, openApp, isOpen: () => open };
}
