// The laptop in your backpack: "VibeOS" with Vibe Code (a pretend AI pair-programmer that streams
// real, working code into an editor and runs it in a sandboxed preview), the arcade games, your
// saved projects, the real agent routes (MCP / API key / PDF) and a toy terminal.
// The AI is a demo: it matches what you ask for against a set of app templates and edits them
// (colour, dark/light, size, name). It never calls a model or the network.

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------------ the pretend AI
const COLORS = { turquoise: '#2fb6a3', turquesa: '#2fb6a3', teal: '#2fb6a3', blue: '#3b82f6', azul: '#3b82f6', red: '#e5484d', rojo: '#e5484d', roja: '#e5484d',
  green: '#30a46c', verde: '#30a46c', purple: '#8e4ec6', morado: '#8e4ec6', morada: '#8e4ec6', violet: '#8e4ec6', pink: '#e93d82', rosa: '#e93d82',
  orange: '#f76b15', naranja: '#f76b15', yellow: '#e2a336', amarillo: '#e2a336', gold: '#d9a440', dorado: '#d9a440', black: '#2b2f36', negro: '#2b2f36' };
const ES_WORDS = /(?:^|[^a-záéíóúñ])(haz|hazlo|hazme|crea|creame|créame|quiero|ponle|ponlo|cambia|llámalo|llamalo|oscuro|oscura|claro|clara|turquesa|azul|rojo|verde|morado|rosa|naranja|amarillo|dorado|juego|tareas|calculadora|temporizador|página|pagina|más|grande|pequeño)(?=$|[^a-záéíóúñ])/i;
const ES_SMALL = /(?:^|[^a-záéíóúñ])(una|un|que|con|para|el|la|los|las|de|y|mi)(?=$|[^a-záéíóúñ])/gi;
const isSpanish = p => ES_WORDS.test(p) || (p.match(ES_SMALL) || []).length >= 2;

const BASE = o => `:root{--bg:${o.dark ? '#0f141b' : '#f6f4ef'};--fg:${o.dark ? '#eef1f4' : '#1b2027'};--card:${o.dark ? '#18202a' : '#ffffff'};--muted:${o.dark ? '#8b96a3' : '#6b7380'};--accent:${o.accent}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font:${Math.round(16 * o.scale)}px/1.5 system-ui,sans-serif}
h1{margin:0 0 12px;font-size:1.6em}
.card{background:var(--card);border-radius:16px;padding:28px;width:min(420px,92vw);box-shadow:0 10px 30px rgba(0,0,0,.12)}
button{font:inherit;border:0;border-radius:10px;padding:10px 16px;background:var(--accent);color:#fff;cursor:pointer}
button.ghost{background:transparent;color:var(--fg);box-shadow:inset 0 0 0 1px var(--muted)}
input{font:inherit;padding:10px;border-radius:10px;border:1px solid var(--muted);background:transparent;color:var(--fg)}`;

const TEMPLATES = {
  timer: { words: ['pomodoro', 'timer', 'focus', 'countdown', 'temporizador', 'cronometro', 'cronómetro'], name: 'Focus Timer', label: 'a pomodoro timer', es: 'un temporizador pomodoro',
    plan: ['Timer layout with a progress ring', 'Start, pause and reset', 'Break message when it ends'],
    body: o => `<div class="card" style="text-align:center">
  <h1>${esc(o.title)}</h1>
  <svg viewBox="0 0 120 120" width="200">
    <circle cx="60" cy="60" r="52" fill="none" stroke="var(--muted)" stroke-opacity=".25" stroke-width="8"/>
    <circle id="ring" cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="326.7"/>
    <text id="t" x="60" y="68" text-anchor="middle" font-size="24" fill="currentColor">25:00</text>
  </svg>
  <p><button id="go">Start</button> <button class="ghost" id="reset">Reset</button></p>
  <p id="m" style="color:var(--muted)">Focus for 25 minutes.</p>
</div>
<script>
let total = 25 * 60, left = total, tick = null;
const t = document.getElementById('t'), ring = document.getElementById('ring'), go = document.getElementById('go');
function draw() {
  t.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
  ring.style.strokeDashoffset = 326.7 * (1 - left / total);
}
go.onclick = () => {
  if (tick) { clearInterval(tick); tick = null; go.textContent = 'Start'; return; }
  go.textContent = 'Pause';
  tick = setInterval(() => {
    left = Math.max(0, left - 1); draw();
    if (!left) { clearInterval(tick); tick = null; go.textContent = 'Start'; document.getElementById('m').textContent = 'Break time!'; }
  }, 1000);
};
document.getElementById('reset').onclick = () => { clearInterval(tick); tick = null; left = total; go.textContent = 'Start'; draw(); };
draw();
</script>` },

  todo: { words: ['todo', 'to-do', 'task', 'tasks', 'checklist', 'tareas', 'pendientes', 'lista'], name: 'Today', label: 'a to-do list', es: 'una lista de tareas',
    plan: ['Input and list layout', 'Add, tick and delete tasks', 'Count what is left'],
    body: o => `<div class="card">
  <h1>${esc(o.title)}</h1>
  <form id="f" style="display:flex;gap:8px"><input id="i" placeholder="Add a task" style="flex:1"><button>Add</button></form>
  <ul id="l" style="list-style:none;padding:0;margin:16px 0 0;display:grid;gap:8px"></ul>
  <p id="c" style="color:var(--muted);margin:12px 0 0"></p>
</div>
<script>
const items = [{ t: 'Ship the landing page', d: true }, { t: 'Connect my agent over MCP', d: false }, { t: 'Ask the tribe for votes', d: false }];
const l = document.getElementById('l');
function draw() {
  l.innerHTML = '';
  items.forEach((it, k) => {
    const li = document.createElement('li');
    li.style.cssText = 'display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:color-mix(in srgb, var(--accent) 12%, transparent)';
    li.innerHTML = '<input type="checkbox"' + (it.d ? ' checked' : '') + '><span style="flex:1"></span><button class="ghost" style="padding:4px 10px">×</button>';
    const s = li.querySelector('span'); s.textContent = it.t; if (it.d) s.style.cssText += ';text-decoration:line-through;opacity:.6';
    li.querySelector('input').onchange = () => { it.d = !it.d; draw(); };
    li.querySelector('button').onclick = () => { items.splice(k, 1); draw(); };
    l.appendChild(li);
  });
  document.getElementById('c').textContent = items.filter(i => !i.d).length + ' left';
}
document.getElementById('f').onsubmit = e => {
  e.preventDefault(); const v = document.getElementById('i').value.trim();
  if (v) { items.push({ t: v, d: false }); document.getElementById('i').value = ''; draw(); }
};
draw();
</script>` },

  snake: { words: ['snake', 'serpiente', 'culebra', 'game', 'juego', 'arcade'], name: 'Snake', label: 'a snake game', es: 'un juego de la serpiente',
    plan: ['Canvas board, 15 by 15', 'Arrow keys and WASD', 'Food, score and game over'],
    body: o => `<div class="card" style="text-align:center">
  <h1>${esc(o.title)}</h1>
  <canvas id="c" width="300" height="300" style="background:color-mix(in srgb, var(--fg) 6%, transparent);border-radius:12px;max-width:100%"></canvas>
  <p id="s" style="color:var(--muted)">Click the board, then use the arrow keys.</p>
</div>
<script>
const c = document.getElementById('c'), x = c.getContext('2d'), N = 15, S = 20;
const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent');
let sn = [[7, 7]], d = [1, 0], food = [3, 3], score = 0, alive = true;
addEventListener('keydown', e => {
  const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
  if (m && (m[0] !== -d[0] || m[1] !== -d[1])) { d = m; e.preventDefault(); }
  if (!alive && e.key === ' ') { sn = [[7, 7]]; d = [1, 0]; score = 0; alive = true; }
});
setInterval(() => {
  if (!alive) return;
  const h = [(sn[0][0] + d[0] + N) % N, (sn[0][1] + d[1] + N) % N];
  if (sn.some(p => p[0] === h[0] && p[1] === h[1])) { alive = false; document.getElementById('s').textContent = 'Game over: ' + score + '. Press space.'; return; }
  sn.unshift(h);
  if (h[0] === food[0] && h[1] === food[1]) { score++; food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; document.getElementById('s').textContent = 'Score ' + score; }
  else sn.pop();
  x.clearRect(0, 0, 300, 300);
  x.fillStyle = '#f2c06b'; x.fillRect(food[0] * S + 3, food[1] * S + 3, S - 6, S - 6);
  x.fillStyle = acc; sn.forEach(p => x.fillRect(p[0] * S + 1, p[1] * S + 1, S - 2, S - 2));
}, 130);
</script>` },

  landing: { words: ['landing', 'startup', 'website', 'web', 'homepage', 'portfolio', 'site', 'página', 'pagina', 'sitio'], name: 'Nimbus', label: 'a landing page', es: 'una landing page',
    plan: ['Header and hero', 'Three feature cards', 'Call to action'],
    body: o => `<style>
  body { display: block; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 18px 28px; }
  main { padding: 40px 28px; max-width: 760px; }
  h1 { font-size: 2.6em; line-height: 1.05; margin: 0 0 14px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-top: 36px; }
  .grid div { background: var(--card); border-radius: 14px; padding: 16px; }
  .grid p { color: var(--muted); margin: 6px 0 0; }
</style>
<header><b style="font-size:1.2em">${esc(o.title)}</b><button class="ghost">Sign in</button></header>
<main>
  <h1>${esc(o.title)} does the boring part for you.</h1>
  <p style="color:var(--muted);font-size:1.15em">Set it up in five minutes. Your agent keeps it running after that.</p>
  <p><button>Get started</button> <button class="ghost">Book a demo</button></p>
  <div class="grid">
    <div><b>Connect</b><p>Plug in the tools you already use.</p></div>
    <div><b>Automate</b><p>Let an agent handle the repeat work.</p></div>
    <div><b>Ship</b><p>Publish to your island on Vibe Tribe.</p></div>
  </div>
</main>` },

  tip: { words: ['tip', 'calculator', 'calc', 'split', 'bill', 'propina', 'calculadora', 'cuenta'], name: 'Tip Split', label: 'a tip calculator', es: 'una calculadora de propinas',
    plan: ['Bill, tip and people inputs', 'Live total per person', 'Slider for the tip'],
    body: o => `<style>
  label { display: grid; gap: 6px; margin: 12px 0; color: var(--muted); }
  input[type=range] { accent-color: var(--accent); }
</style>
<div class="card">
  <h1>${esc(o.title)}</h1>
  <label>Bill <input id="b" type="number" value="48"></label>
  <label>Tip <span id="pv">15</span>% <input id="p" type="range" min="0" max="30" value="15"></label>
  <label>People <input id="n" type="number" value="2" min="1"></label>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:16px;border-top:1px solid color-mix(in srgb, var(--muted) 40%, transparent)">
    <span>Each pays</span><b id="o" style="font-size:1.6em;color:var(--accent)"></b>
  </div>
</div>
<script>
const $ = i => document.getElementById(i);
function calc() {
  const b = +$('b').value || 0, p = +$('p').value, n = Math.max(1, +$('n').value || 1);
  $('pv').textContent = p; $('o').textContent = '$' + (b * (1 + p / 100) / n).toFixed(2);
}
['b', 'p', 'n'].forEach(i => $(i).oninput = calc); calc();
</script>` },

  quiz: { words: ['quiz', 'trivia', 'question', 'questions', 'preguntas', 'test'], name: 'Tribe Quiz', label: 'a quiz', es: 'un quiz',
    plan: ['Question card', 'Answer buttons with feedback', 'Final score'],
    body: o => `<div class="card">
  <h1>${esc(o.title)}</h1>
  <p id="q" style="font-size:1.15em"></p><div id="a" style="display:grid;gap:8px"></div>
  <p id="r" style="color:var(--muted)"></p>
</div>
<script>
const Q = [
  ['What is the first landmark in Tribe Center?', ['A gold arch', 'A lighthouse', 'A clock tower'], 0],
  ['How many net votes add a tile to a room?', ['5', '10', '25'], 1],
  ['Which route lets an agent build your room?', ['Fax', 'MCP', 'Carrier pigeon'], 1],
];
let i = 0, score = 0;
function show() {
  const a = document.getElementById('a'); a.innerHTML = '';
  if (i >= Q.length) { document.getElementById('q').textContent = 'You got ' + score + ' of ' + Q.length + '.'; document.getElementById('r').textContent = ''; return; }
  document.getElementById('q').textContent = Q[i][0];
  Q[i][1].forEach((t, k) => {
    const b = document.createElement('button'); b.className = 'ghost'; b.textContent = t;
    b.onclick = () => { const ok = k === Q[i][2]; if (ok) score++; document.getElementById('r').textContent = ok ? 'Right!' : 'Not quite.'; i++; setTimeout(show, 600); };
    a.appendChild(b);
  });
}
show();
</script>` },

  clicker: { words: ['clicker', 'counter', 'click', 'idle', 'contador', 'clics'], name: 'Vibe Clicker', label: 'a clicker game', es: 'un juego de clics',
    plan: ['Big button and counter', 'An upgrade that clicks for you', 'Per-second rate'],
    body: o => `<div class="card" style="text-align:center">
  <h1>${esc(o.title)}</h1>
  <p style="font-size:2.4em;margin:8px 0" id="n">0</p>
  <p style="color:var(--muted);margin-top:0" id="rate">0 vibes per second</p>
  <button id="tap" style="font-size:1.3em;padding:18px 30px;border-radius:50px">Make a vibe</button>
  <p><button class="ghost" id="buy">Hire an agent (10)</button></p>
</div>
<script>
let n = 0, agents = 0;
const draw = () => { document.getElementById('n').textContent = Math.floor(n); document.getElementById('rate').textContent = agents + ' vibes per second'; document.getElementById('buy').textContent = 'Hire an agent (' + (10 + agents * 5) + ')'; };
document.getElementById('tap').onclick = () => { n++; draw(); };
document.getElementById('buy').onclick = () => { const cost = 10 + agents * 5; if (n >= cost) { n -= cost; agents++; draw(); } };
setInterval(() => { n += agents / 10; draw(); }, 100);
</script>` },

  hello: { words: [], name: 'My App', label: 'a small app', es: 'una app pequeña',
    plan: ['Page layout', 'Your text', 'A button that responds'],
    body: o => `<div class="card" style="text-align:center">
  <h1>${esc(o.title)}</h1>
  <p style="color:var(--muted)">${esc(o.prompt)}</p>
  <button id="b">Say hi</button>
  <p id="o"></p>
</div>
<script>
let hi = 0;
document.getElementById('b').onclick = () => { hi++; document.getElementById('o').textContent = 'Hi ×' + hi; };
</script>` },
};

export function buildHtml(key, o) {
  const t = TEMPLATES[key];
  return `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${esc(o.title)}</title>\n<style>\n${BASE(o)}\n</style>\n</head>\n<body>\n${t.body(o)}\n</body>\n</html>\n`;
}

// what the AI decides to do with a prompt: a new app, or a change to the current one
export function interpret(prompt, current) {
  const p = prompt.toLowerCase(), words = p.split(/[^a-záéíóúñ0-9-]+/);
  const es = isSpanish(prompt);
  const named = prompt.match(/(?:called|named|call it|llamad[oa]|que se llame|llámalo|llamalo|ponle de nombre)\s+"?([^"\n.,]{2,30})"?/i)?.[1]?.trim();
  const color = Object.keys(COLORS).find(c => words.includes(c));
  const dark = /\b(dark|oscur[oa]|night|noche)\b/.test(p) ? true : /\b(light|clar[oa]|white|blanc[oa])\b/.test(p) ? false : undefined;
  const scale = /\b(bigger|larger|grande|más grande|mas grande)\b/.test(p) ? 1.2 : /\b(smaller|pequeñ[oa]|chic[oa])\b/.test(p) ? 0.88 : undefined;
  const key = Object.keys(TEMPLATES).find(k => TEMPLATES[k].words.some(w => words.includes(w)));
  if (key || !current) {
    const k = key || 'hello';
    const opts = { accent: COLORS[color] || '#2fb6a3', dark: dark ?? false, scale: scale ?? 1, title: named || TEMPLATES[k].name, prompt };
    return { kind: 'new', key: k, opts, es };
  }
  const opts = { ...current.opts };
  const changes = [];
  if (color) { opts.accent = COLORS[color]; changes.push(es ? `color ${color}` : `${color} accent`); }
  if (dark !== undefined) { opts.dark = dark; changes.push(dark ? (es ? 'modo oscuro' : 'dark mode') : (es ? 'modo claro' : 'light mode')); }
  if (scale !== undefined) { opts.scale = Math.max(0.7, Math.min(1.6, opts.scale * scale)); changes.push(scale > 1 ? (es ? 'más grande' : 'bigger text') : (es ? 'más pequeño' : 'smaller text')); }
  if (named) { opts.title = named; changes.push(es ? `nombre "${named}"` : `named "${named}"`); }
  return { kind: changes.length ? 'edit' : 'unknown', key: current.key, opts, es, changes };
}

// very small syntax colouring for the editor
function highlight(code) {
  return esc(code)
    .replace(/(&lt;\/?)([a-z0-9-]+)/gi, '$1<b class="tg">$2</b>')
    .replace(/(&quot;[^&\n]*?&quot;|'[^'\n]*?')/g, '<i class="st">$1</i>')
    .replace(/\b(const|let|function|return|if|else|for|new|document|setInterval|clearInterval|addEventListener)\b/g, '<u class="kw">$1</u>')
    .replace(/(--[a-z-]+)/g, '<s class="vr">$1</s>');
}

// ------------------------------------------------------------------ VibeOS
const APPS = [
  ['code', 'Vibe Code', '#2fb6a3', '<path d="M8.5 7 4 12l4.5 5M15.5 7 20 12l-4.5 5M13.5 4.5l-3 15"/>'],
  ['arcade', 'Arcade', '#ff4fa3', '<path d="M7 8h10a4.5 4.5 0 0 1 0 9c-1.5 0-2.2-.8-2.8-1.8H9.8C9.2 16.2 8.5 17 7 17a4.5 4.5 0 0 1 0-9Z"/><path d="M7.5 11v3M6 12.5h3"/>'],
  ['projects', 'Projects', '#F2C06B', '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>'],
  ['agent', 'Agent', '#4f8fe6', '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 7V4M9.5 12h.01M14.5 12h.01M9.5 15h5"/>'],
  ['terminal', 'Terminal', '#3a404c', '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m7.5 10 3 2.5-3 2.5M12.5 15h4"/>'],
];

export function createLaptop(api) {
  const KEY = 'vt-laptop';
  const save = Object.assign({ projects: [] }, api.store.get(KEY, {}));
  const persist = () => api.store.set(KEY, save);

  const css = document.createElement('style');
  css.textContent = `
  #laptop { position:fixed; inset:0; display:none; place-items:center; z-index:11; background:rgba(8,12,18,.45); }
  #laptop.on { display:grid; }
  #laptop .lid { width:min(1120px, 96vw); height:min(700px, 86vh); background:#15181e; border-radius:18px 18px 6px 6px; padding:14px 14px 18px; box-shadow:0 30px 80px rgba(0,0,0,.5), inset 0 0 0 1.5px #2c313b; position:relative; }
  #laptop .lid::before { content:''; position:absolute; top:5px; left:50%; width:6px; height:6px; margin-left:-3px; border-radius:50%; background:#2c313b; }
  #laptop .base { width:min(1240px, 99vw); height:14px; margin:0 auto; background:linear-gradient(#c7ccd3,#8f96a0); border-radius:0 0 14px 14px; position:relative; }
  #laptop .base::after { content:''; position:absolute; left:50%; top:0; width:120px; height:5px; margin-left:-60px; background:#a8aeb7; border-radius:0 0 6px 6px; }
  #laptop .scr { width:100%; height:100%; border-radius:6px; overflow:hidden; position:relative; background:#10151D; color:#e9edf1; font:14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; display:flex; flex-direction:column; user-select:text; }
  #laptop .bar { height:28px; flex:none; display:flex; align-items:center; gap:14px; padding:0 12px; background:rgba(255,255,255,.06); font-size:12.5px; color:#cfd5db; }
  #laptop .bar b { color:#fff; } #laptop .bar .sp { margin-left:auto; } #laptop .bar button { background:none; box-shadow:none; color:#cfd5db; padding:2px 6px; font-size:12.5px; }
  #laptop .desk { flex:1; position:relative; overflow:hidden; }
  #laptop .wall { position:absolute; inset:0; display:grid; place-items:center; color:rgba(244,241,233,.16); pointer-events:none; }
  #laptop .wall svg { width:min(420px, 50%); }
  #laptop .icons { position:absolute; left:18px; top:16px; display:grid; gap:14px; }
  #laptop .icon { width:78px; display:grid; justify-items:center; gap:5px; cursor:pointer; font-size:12px; color:#e9edf1; text-align:center; }
  #laptop .icon i, #laptop .dockbar i { width:46px; height:46px; border-radius:12px; display:grid; place-items:center; }
  #laptop .icon svg, #laptop .dockbar svg { width:24px; height:24px; fill:none; stroke:#fff; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
  #laptop .dockbar { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); display:flex; gap:8px; padding:7px; border-radius:18px; background:rgba(255,255,255,.1); box-shadow:inset 0 0 0 1px rgba(255,255,255,.14); z-index:3; }
  #laptop .dockbar div { cursor:pointer; }
  #laptop .win { position:absolute; inset:12px 12px 74px; background:#161c25; border-radius:12px; box-shadow:0 14px 40px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,255,255,.08); display:none; flex-direction:column; overflow:hidden; z-index:2; }
  #laptop .win.on { display:flex; }
  #laptop .wt { height:34px; flex:none; display:flex; align-items:center; gap:8px; padding:0 12px; border-bottom:1px solid rgba(255,255,255,.07); font-size:13px; color:#cfd5db; }
  #laptop .wt .dots { display:flex; gap:6px; } #laptop .wt .dots span { width:11px; height:11px; border-radius:50%; background:#3a414d; cursor:pointer; } #laptop .wt .dots span:first-child { background:#e5484d; }
  #laptop .wb { flex:1; overflow:auto; }
  #laptop button { font:inherit; border:0; border-radius:8px; padding:7px 12px; background:rgba(255,255,255,.1); color:#fff; cursor:pointer; box-shadow:none; }
  #laptop button.pri { background:#2f9c95; }
  #laptop input, #laptop textarea { font:inherit; color:#fff; background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.14); border-radius:10px; padding:9px 11px; }
  /* Vibe Code */
  #laptop .vc { display:grid; grid-template-columns:300px 1fr 1fr; height:100%; }
  #laptop .chat { display:flex; flex-direction:column; border-right:1px solid rgba(255,255,255,.07); min-height:0; }
  #laptop .msgs { flex:1; overflow:auto; padding:12px; display:grid; gap:10px; align-content:start; }
  #laptop .m { padding:9px 11px; border-radius:12px; font-size:13.5px; white-space:pre-wrap; }
  #laptop .m.me { background:#2f9c95; justify-self:end; max-width:88%; }
  #laptop .m.ai { background:rgba(255,255,255,.06); }
  #laptop .m.ai small { display:block; color:#8b96a3; font-size:11.5px; margin-bottom:3px; }
  #laptop .plan { list-style:none; margin:6px 0 0; padding:0; display:grid; gap:3px; font-size:12.5px; color:#cfd5db; }
  #laptop .plan li::before { content:'○ '; color:#8b96a3; } #laptop .plan li.ok::before { content:'● '; color:#72C6BD; }
  #laptop .chips { display:flex; flex-wrap:wrap; gap:6px; padding:0 12px 8px; }
  #laptop .chips button { font-size:12px; padding:5px 9px; border-radius:8px; background:rgba(255,255,255,.07); }
  #laptop .compose { display:flex; gap:6px; padding:10px 12px; border-top:1px solid rgba(255,255,255,.07); }
  #laptop .compose input { flex:1; }
  #laptop .ed { display:flex; flex-direction:column; min-width:0; border-right:1px solid rgba(255,255,255,.07); }
  #laptop .tb { display:flex; gap:6px; align-items:center; padding:7px 10px; border-bottom:1px solid rgba(255,255,255,.07); font-size:12.5px; color:#cfd5db; }
  #laptop .tb .sp { margin-left:auto; } #laptop .tb button { padding:4px 9px; font-size:12px; }
  #laptop pre { margin:0; flex:1; overflow:auto; padding:10px 0; font:12.5px/1.55 ui-monospace, "SF Mono", Consolas, monospace; color:#d6dde4; counter-reset:ln; tab-size:2; }
  #laptop pre .ln { display:block; padding:0 12px 0 48px; position:relative; white-space:pre; }
  #laptop pre .ln::before { counter-increment:ln; content:counter(ln); position:absolute; left:0; width:36px; text-align:right; color:#4f5a67; }
  #laptop pre b.tg { color:#72C6BD; font-weight:400; } #laptop pre i.st { color:#F2C06B; font-style:normal; } #laptop pre u.kw { color:#c49bff; text-decoration:none; } #laptop pre s.vr { color:#ff9e7a; text-decoration:none; }
  #laptop .pv { display:flex; flex-direction:column; min-width:0; background:#0c1016; }
  #laptop .pv iframe { flex:1; border:0; width:100%; background:#fff; }
  #laptop .pv .empty { flex:1; display:grid; place-items:center; color:#6b7684; font-size:13px; text-align:center; padding:20px; }
  /* other apps */
  #laptop .pad { padding:18px 22px; } #laptop h2 { margin:0 0 6px; font-size:20px; } #laptop .mut { color:#8b96a3; }
  #laptop .tiles { display:grid; grid-template-columns:repeat(auto-fill, minmax(190px, 1fr)); gap:12px; margin-top:14px; }
  #laptop .tile { background:rgba(255,255,255,.05); border-radius:12px; padding:14px; cursor:pointer; box-shadow:inset 0 0 0 1px rgba(255,255,255,.07); }
  #laptop .tile:hover { background:rgba(255,255,255,.09); } #laptop .tile b { display:block; margin-bottom:3px; }
  #laptop .steps { counter-reset:s; list-style:none; padding:0; display:grid; gap:10px; margin:14px 0; }
  #laptop .steps li { counter-increment:s; padding-left:34px; position:relative; } #laptop .steps li::before { content:counter(s); position:absolute; left:0; top:0; width:24px; height:24px; border-radius:50%; background:#2f9c95; display:grid; place-items:center; font-size:12px; }
  #laptop code.url { display:inline-block; background:rgba(255,255,255,.08); padding:4px 8px; border-radius:6px; font:12.5px ui-monospace, monospace; color:#F2C06B; user-select:all; }
  #laptop .term { height:100%; background:#0b0e12; padding:12px 14px; font:13px/1.5 ui-monospace, Consolas, monospace; color:#cfe8e3; overflow:auto; white-space:pre-wrap; }
  #laptop .term input { background:none; border:0; padding:0; color:#fff; font:inherit; width:70%; outline:none; }
  @media (max-width:900px) { #laptop .vc { grid-template-columns:1fr; grid-template-rows:auto 1fr 1fr; } #laptop .chat { max-height:42%; border-right:0; } #laptop .icons { display:none; } #laptop .lid { height:88vh; padding:8px; } }`;
  document.head.appendChild(css);

  const el = document.createElement('div'); el.id = 'laptop';
  const appIcon = a => `<i style="background:${a[2]}"><svg viewBox="0 0 24 24">${a[3]}</svg></i>`;
  el.innerHTML = `<div><div class="lid"><div class="scr">
    <div class="bar"><b>VibeOS</b><span id="lpApp">Desktop</span><span class="sp"></span><span id="lpClock"></span><button id="lpClose" title="Close the laptop (Esc)">Close ✕</button></div>
    <div class="desk">
      <div class="wall"><svg viewBox="0 0 200 120" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M10 80 100 35l90 45-90 45Z"/><path d="M80 82V58a20 20 0 0 1 40 0v24M88 82V60a12 12 0 0 1 24 0v22"/></svg></div>
      <div class="icons">${APPS.map(a => `<div class="icon" data-open="${a[0]}">${appIcon(a)}${a[1]}</div>`).join('')}</div>
      <div class="win" id="lpWin"><div class="wt"><div class="dots"><span id="lpX" title="Close window"></span><span></span><span></span></div><span id="lpTitle"></span></div><div class="wb" id="lpBody"></div></div>
      <div class="dockbar">${APPS.map(a => `<div data-open="${a[0]}" title="${a[1]}">${appIcon(a)}</div>`).join('')}</div>
    </div>
  </div></div><div class="base"></div></div>`;
  document.body.appendChild(el);
  const $ = id => el.querySelector('#' + id);
  let open = false, clockT = 0;
  const clock = () => { $('lpClock').textContent = new Date().toTimeString().slice(0, 5); };

  function toggle(force) {
    open = force ?? !open; el.classList.toggle('on', open);
    if (open) { clock(); clockT = setInterval(clock, 10000); api.sfx?.click(); if (!$('lpWin').classList.contains('on')) show('code'); }
    else { clearInterval(clockT); stopTyping(); }
    api.onToggle?.(open);
  }
  function closeWin() { $('lpWin').classList.remove('on'); $('lpApp').textContent = 'Desktop'; stopTyping(); }
  function show(app) {
    const a = APPS.find(x => x[0] === app); stopTyping();
    $('lpTitle').textContent = a[1]; $('lpApp').textContent = a[1]; $('lpWin').classList.add('on');
    const b = $('lpBody'); b.innerHTML = '';
    VIEWS[app](b);
  }
  el.addEventListener('click', e => { const t = e.target.closest('[data-open]'); if (t) show(t.dataset.open); });
  $('lpClose').onclick = () => toggle(false);
  $('lpX').onclick = closeWin;
  el.addEventListener('pointerdown', e => { if (e.target === el) toggle(false); });
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); toggle(false); } }, true);

  // ---- streaming helpers
  let timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function stopTyping() { timers.forEach(clearTimeout); timers = []; }

  // ---- Vibe Code
  let project = null;   // { key, opts, html }
  const SUGGEST = ['a pomodoro timer', 'a to-do list', 'a snake game', 'a landing page for my startup called Nimbus', 'a tip calculator', 'a quiz', 'make it dark', 'make it turquoise'];
  const VIEWS = {
    code(b) {
      b.innerHTML = `<div class="vc">
        <div class="chat"><div class="msgs" id="vcMsgs"></div><div class="chips" id="vcChips"></div>
          <form class="compose" id="vcForm"><input id="vcIn" placeholder="Describe an app, or ask for a change" autocomplete="off"><button class="pri">Send</button></form></div>
        <div class="ed"><div class="tb"><span id="vcFile">index.html</span><span class="sp"></span><button id="vcCopy">Copy</button><button id="vcDl">Download</button><button class="pri" id="vcShip">Ship it</button></div><pre id="vcCode"></pre></div>
        <div class="pv"><div class="tb"><span>Preview</span><span class="sp mut" id="vcState"></span></div><div class="empty" id="vcEmpty">Your app runs here.</div></div>
      </div>`;
      const msgs = b.querySelector('#vcMsgs');
      const say = (who, html) => { const d = document.createElement('div'); d.className = 'm ' + who; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
      say('ai', `<small>Vibe Code · demo AI, runs offline</small>Tell me what to build and I'll write it and run it on the right. Then ask for changes: a colour, dark mode, a name.`);
      b.querySelector('#vcChips').innerHTML = SUGGEST.map(s => `<button type="button">${esc(s)}</button>`).join('');
      b.querySelectorAll('#vcChips button').forEach(x => x.onclick = () => send(x.textContent));
      b.querySelector('#vcForm').onsubmit = e => { e.preventDefault(); const v = b.querySelector('#vcIn').value.trim(); if (v) { b.querySelector('#vcIn').value = ''; send(v); } };
      const codeEl = b.querySelector('#vcCode');
      const setCode = (src, n) => { codeEl.innerHTML = highlight(src.slice(0, n)).split('\n').map(l => `<span class="ln">${l || ' '}</span>`).join(''); codeEl.scrollTop = codeEl.scrollHeight; };
      const run = html => {
        b.querySelector('#vcEmpty')?.remove(); let f = b.querySelector('.pv iframe');
        if (!f) { f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.title = 'App preview'; b.querySelector('.pv').appendChild(f); }
        f.srcdoc = html; b.querySelector('#vcState').textContent = 'running';
      };
      if (project) { setCode(project.html, project.html.length); run(project.html); b.querySelector('#vcFile').textContent = slug(project.opts.title) + '.html'; }

      function send(text) {
        stopTyping();
        say('me', esc(text));
        const r = interpret(text, project);
        if (r.kind === 'unknown') {
          say('ai', `<small>Vibe Code</small>${r.es ? 'Puedo cambiar el color (turquesa, azul, rosa…), modo oscuro o claro, el tamaño o el nombre ("llámalo X"). O pídeme otra app.' : 'I can change the colour (turquoise, blue, pink…), dark or light mode, the size, or the name ("call it X"). Or ask me for a different app.'}`);
          return;
        }
        const t = TEMPLATES[r.key], html = buildHtml(r.key, r.opts);
        const intro = r.kind === 'new'
          ? (r.es ? `Vale. Te hago ${t.es}${r.opts.title !== t.name ? ` llamada "${r.opts.title}"` : ''}.` : `On it. Building ${t.label}${r.opts.title !== t.name ? ` called "${r.opts.title}"` : ''}.`)
          : (r.es ? `Hecho: ${r.changes.join(', ')}.` : `Done: ${r.changes.join(', ')}.`);
        const steps = r.kind === 'new' ? t.plan : [r.es ? 'Actualizar las variables de estilo' : 'Update the style variables'];
        const m = say('ai', `<small>Vibe Code</small><span class="tx"></span><ul class="plan">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`);
        b.querySelector('#vcState').textContent = r.es ? 'pensando…' : 'thinking…';
        // stream the reply, tick the plan, type the code, then run it
        let k = 0; const tx = m.querySelector('.tx');
        const typeReply = () => { k = Math.min(intro.length, k + 3); tx.textContent = intro.slice(0, k); if (k < intro.length) later(18, typeReply); else tickPlan(0); };
        const tickPlan = i => { const li = m.querySelectorAll('.plan li'); if (i < li.length) { li[i].classList.add('ok'); later(380, () => tickPlan(i + 1)); } else typeCode(0); };
        const typeCode = n => {
          b.querySelector('#vcState').textContent = r.es ? 'escribiendo…' : 'writing…';
          const next = Math.min(html.length, n + 60); setCode(html, next);
          if (next < html.length) later(16, () => typeCode(next));
          else { project = { key: r.key, opts: r.opts, html }; b.querySelector('#vcFile').textContent = slug(r.opts.title) + '.html'; run(html); api.sfx?.click();
            say('ai', `<small>Vibe Code</small>${r.es ? 'Listo, ya funciona a la derecha. Pulsa "Ship it" para guardarla en Projects.' : 'Ready. It is running on the right. Press "Ship it" to save it to Projects.'}`); }
        };
        later(250, typeReply);
      }
      b.querySelector('#vcCopy').onclick = () => { if (project) navigator.clipboard?.writeText(project.html).then(() => api.toast('Code copied.'), () => {}); };
      b.querySelector('#vcDl').onclick = () => { if (!project) return; const a = document.createElement('a'); a.download = slug(project.opts.title) + '.html'; a.href = URL.createObjectURL(new Blob([project.html], { type: 'text/html' })); a.click(); };
      b.querySelector('#vcShip').onclick = () => {
        if (!project) { api.toast('Build something first.'); return; }
        save.projects = save.projects.filter(p => p.opts.title !== project.opts.title);
        save.projects.push({ key: project.key, opts: project.opts, at: Date.now() }); if (save.projects.length > 12) save.projects.shift(); persist();
        api.onShip?.(project.opts.title);
      };
    },
    arcade(b) {
      const games = api.games();
      b.innerHTML = `<div class="pad"><h2>Arcade</h2><div class="mut">The Vibe Arcade machines, on your laptop. Best scores count for tickets too.</div>
        <div class="tiles">${games.map(g => `<div class="tile" data-g="${g.id}"><b>${esc(g.name)}</b><span class="mut">Best ${g.best}</span></div>`).join('')}</div></div>`;
      b.querySelectorAll('[data-g]').forEach(t => t.onclick = () => api.play(t.dataset.g));
    },
    projects(b) {
      b.innerHTML = `<div class="pad"><h2>Projects</h2><div class="mut">Apps you shipped from Vibe Code. Open one to keep working on it.</div>
        <div class="tiles">${save.projects.slice().reverse().map((p, i) => `<div class="tile" data-p="${save.projects.length - 1 - i}"><b>${esc(p.opts.title)}</b><span class="mut">${esc(TEMPLATES[p.key].label)} · ${new Date(p.at).toLocaleDateString()}</span></div>`).join('') || '<div class="mut">Nothing yet. Build something in Vibe Code and press Ship it.</div>'}</div></div>`;
      b.querySelectorAll('[data-p]').forEach(t => t.onclick = () => { const p = save.projects[+t.dataset.p]; project = { key: p.key, opts: p.opts, html: buildHtml(p.key, p.opts) }; show('code'); });
    },
    agent(b) {
      const info = api.agentInfo();
      b.innerHTML = `<div class="pad"><h2>Build your room with a real agent</h2>
        <div class="mut">Vibe Code above is a toy. Your island is built by your own agent (Claude Code, Codex, Gemini CLI…) through Vibe Tribe.</div>
        <ol class="steps">
          <li><b>MCP</b><br><span class="mut">Add this server to your agent, link your account, then ask it to build your room.</span><br><code class="url">${esc(info.mcp)}</code></li>
          <li><b>API key</b><br><span class="mut">Or have the agent send the room with your personal key: <code class="url">POST ${esc(info.api)}</code></span></li>
          <li><b>PDF and image</b><br><span class="mut">Or download the room brief PDF for an image agent and upload the transparent PNG it draws.</span></li>
          <li><b>Admin approval</b><br><span class="mut">Every route makes a private draft. Once an admin approves it, your island rises next to the plaza.</span></li>
        </ol>
        <button class="pri" id="agOpen">Open the room builder</button> ${info.live ? '' : '<span class="mut">&nbsp;Demo mode: the builder here is simulated.</span>'}</div>`;
      b.querySelector('#agOpen').onclick = () => { toggle(false); api.builder(); };
    },
    terminal(b) {
      b.innerHTML = `<div class="term" id="tm"></div>`;
      const tm = b.querySelector('#tm');
      const print = t => { const d = document.createElement('div'); d.textContent = t; tm.insertBefore(d, tm.lastChild); tm.scrollTop = tm.scrollHeight; };
      const line = document.createElement('div'); line.innerHTML = `<span style="color:#72C6BD">you@vibeos</span>:~$ <input id="tmIn" autocomplete="off" spellcheck="false">`; tm.appendChild(line);
      const inp = line.querySelector('input'); setTimeout(() => inp.focus(), 50);
      print('VibeOS terminal. Type "help".');
      const CMDS = {
        help: () => 'help, whoami, ls, neofetch, vibe, deploy, mcp, clear',
        whoami: () => api.whoami(),
        ls: () => save.projects.length ? save.projects.map(p => slug(p.opts.title) + '.html').join('  ') : '(empty: ship something from Vibe Code)',
        neofetch: () => `VibeOS 1.0\nhost: Vibe Tribe laptop\nshell: vibesh\nprojects: ${save.projects.length}\nmood: shipping`,
        vibe: () => '~ vibes are immaculate ~',
        mcp: () => api.agentInfo().mcp,
        deploy: () => { let k = 0; const bar = () => { k += 20; print(`deploying ${'#'.repeat(k / 10)}${'.'.repeat(10 - k / 10)} ${k}%`); if (k < 100) later(300, bar); else print('live (pretend). For real, build your room with an agent: type "mcp".'); }; later(200, bar); return 'packing your vibes…'; },
        clear: () => { [...tm.children].slice(0, -1).forEach(c => c.remove()); return null; },
      };
      inp.onkeydown = e => {
        if (e.key !== 'Enter') return;
        const c = inp.value.trim(); inp.value = ''; print('$ ' + c);
        if (!c) return;
        const out = CMDS[c.split(' ')[0]]?.() ?? `vibesh: command not found: ${c.split(' ')[0]}`;
        if (out) print(out);
      };
    },
  };
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';

  return { toggle, isOpen: () => open, projects: () => save.projects.length };
}
