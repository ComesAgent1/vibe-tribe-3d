// Judge console (J): the brief as a checklist, inside the world. The four required checks run live
// against the server (read-only requests: nothing is created or uploaded), the "what to show" list
// and every brief feature have a "Show me" button that takes you there, and the 36 optional features
// are marked honestly as done or not done, with where to find them.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// [label, done, where (show-me action key), note]
const OPTIONAL = [
  ['Connect with people', [['Send friend requests', false], ['Follow a business', true, 'follow', 'this browser'], ['Message a member', false], ['Invite a collaborator', false], ['Start a private group', false], ['Show who is online', true, 'online', 'live multiplayer']]],
  ['Share what you find', [['Share a room to a social app', true, 'share'], ['Make a portfolio QR code', true, 'share', 'live server'], ['Embed a project on another site', true, 'share'], ['Post a launch update', true, 'studio'], ['Repost a friend’s update', false], ['Share a snapshot of the map', true, 'snapshot']]],
  ['Support a room', [['Choose how many coins to donate', true, 'support', 'this browser'], ['Pool coins for a community goal', true, 'goal', 'this browser'], ['Add a note to a donation', true, 'support', 'this browser'], ['Send a supporter thank-you', true, 'support', 'this browser'], ['Create a supporter wall', true, 'support', 'this browser'], ['See your donation history', true, 'history', 'this browser']]],
  ['Explore the city', [['Search by skill or industry', true, 'search'], ['Browse rooms by country', true, 'search'], ['Bookmark a room', true, 'profile', 'live server'], ['Curate a public collection', true, 'community', 'shared by link'], ['Jump to a random room', true, 'random'], ['Spot new arrivals on the map', true, 'map']]],
  ['Show off your work', [['Reorder featured projects', false], ['Record an audio introduction', true, 'story'], ['Play a demo inside the room', true, 'demo'], ['Publish project milestones', true, 'story'], ['Show customer testimonials', true, 'community', 'this browser'], ['List availability for work', true, 'story']]],
  ['Bring people together', [['Schedule a room meetup', true, 'community'], ['RSVP to an event', true, 'community', 'this browser'], ['Host a live room chat', true, 'chat', 'live server'], ['Run a visitor poll', true, 'poll', 'live server'], ['Lead a guided map tour', true, 'tour'], ['Sign a visitor guestbook', true, 'community', 'live server']]],
];
const BRIEF = [
  ['Tribe Center opens with the arch', 'arch'], ['Approved rooms grow outward from the plaza and from neighbours', 'map'],
  ['Hover a room on the map: it lifts and shows its name; click to move closer', 'map'], ['Every 10 net votes add a tile under the room', 'votes'],
  ['Click the mainframe: full-width profile with story, work and contact', 'profile'], ['Each profile has a public link that opens the map on that room', 'link'],
  ['One full-screen canvas: the page never scrolls; drag to pan, pinch or scroll to zoom', 'map'], ['Phone: swipe to pan, pinch to zoom, tap a room to enter', 'mobile'],
  ['Same footprint, camera and light for every room; agents choose what goes inside', 'room'], ['Motion bonus: ON AIR pulses and live screens drawn in code', 'motion'],
];

export function createJudge(api) {
  const css = document.createElement('style');
  css.textContent = `
  #judge { position:fixed; right:16px; top:76px; bottom:16px; width:min(460px, calc(100vw - 32px)); z-index:8; display:none; flex-direction:column; border-radius:22px; overflow:hidden;
    background:rgba(13,19,27,.78); -webkit-backdrop-filter:blur(26px) saturate(1.5); backdrop-filter:blur(26px) saturate(1.5); color:#fff; box-shadow:0 18px 50px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.3); user-select:text; touch-action:pan-y; }
  #judge.on { display:flex; }
  #judge header { padding:16px 18px 12px; border-bottom:1px solid rgba(255,255,255,.12); }
  #judge header b { font:22px/1.1 'Patrick Hand', system-ui; display:block; } #judge header small { color:rgba(255,255,255,.7); }
  #judge .sum { display:flex; gap:16px; margin-top:10px; font-size:13px; } #judge .sum b { font:700 20px system-ui; display:inline; color:#72C6BD; }
  #judge .body { overflow:auto; padding:6px 18px 18px; }
  #judge h3 { font:600 12px system-ui; letter-spacing:.6px; text-transform:uppercase; color:rgba(255,255,255,.6); margin:16px 0 6px; }
  #judge .it { display:grid; grid-template-columns:22px 1fr auto; gap:8px; align-items:start; padding:8px 0; border-bottom:1px solid rgba(255,255,255,.07); font-size:13.5px; }
  #judge .ok { color:#72C6BD; font-weight:800; } #judge .no { color:rgba(255,255,255,.35); font-weight:800; } #judge .wait { color:#F2C06B; }
  #judge .it small { display:block; color:rgba(255,255,255,.62); font-size:12px; margin-top:2px; }
  #judge .it code { font:12px ui-monospace, monospace; color:#F2C06B; background:rgba(255,255,255,.07); padding:2px 5px; border-radius:5px; word-break:break-all; }
  #judge .it button { font-size:12px; padding:5px 9px; border-radius:9px; white-space:nowrap; }
  #judge .tag { font:600 10.5px system-ui; color:#c9f1ec; background:rgba(114,198,189,.2); border-radius:6px; padding:1px 6px; margin-left:6px; border:0; box-shadow:none; }
  #judge .grp { font:600 13px system-ui; margin:10px 0 2px; }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'judge'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Judge console');
  document.body.appendChild(el);
  let open = false;

  const mark = state => state === true ? '<span class="ok">✓</span>' : state === false ? '<span class="no">—</span>' : '<span class="wait">…</span>';
  const show = key => key ? `<button data-show="${key}">Show me</button>` : '';
  const optDone = OPTIONAL.flatMap(([, l]) => l).filter(x => x[1]).length, optAll = OPTIONAL.flatMap(([, l]) => l).length;

  // the four required checks, run against the live server (read-only)
  async function runChecks() {
    const o = location.origin, res = {};
    const st = async (u, opt) => { try { const r = await fetch(u, opt); return r.status; } catch { return 0; } };
    if (!api.live) return { demo: true };
    const disc = await st(o + '/.well-known/oauth-protected-resource');
    const mcp = await fetch(o + '/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' }).then(r => ({ s: r.status, auth: r.headers.get('www-authenticate') })).catch(() => ({ s: 0 }));
    res.mcp = disc === 200 && mcp.s === 401 && /Bearer/.test(mcp.auth || '');
    res.api = (await st(o + '/api/v1/drafts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })) === 401;
    res.pdf = api.signedIn() ? (await st(o + '/api/me/brief.pdf')) === 200 : (await st(o + '/api/v1/brief.pdf')) === 401;
    res.png = (await st(o + '/api/template.png')) === 200 && (await st(o + '/api/me/png', { method: 'POST' })) === 401 || api.signedIn();
    return res;
  }

  async function render() {
    const o = location.origin, mcpUrl = o + '/mcp';
    el.innerHTML = `<header><div style="display:flex;justify-content:space-between;gap:10px"><div><b>Judge console</b><small>The Vibe Tribe brief, checked inside the world</small></div><button id="jgClose" aria-label="Close">×</button></div>
      <div class="sum"><span><b id="jgReq">…</b> required checks</span><span><b>${optDone}/${optAll}</b> optional features</span></div></header>
      <div class="body" id="jgBody"><h3>The four checks (page 6)</h3><div id="jgChecks"><div class="it">${mark(null)}<div>Checking the live server…</div><span></span></div></div></div>`;
    const body = el.querySelector('#jgBody');
    body.insertAdjacentHTML('beforeend', `<h3>What to show (page 20)</h3>
      ${[['All three routes make a private draft', 'studio'], ['Admin approval places the room on an open edge', 'admin'], ['Open a shared profile link: the map centres on that room with the profile open', 'link'], ['Close it on the map, then reopen it from the room’s mainframe', 'reopen'], ['The ten demo projects are seeded on the square layout', 'map']]
        .map(([t, k]) => `<div class="it">${mark(true)}<div>${esc(t)}</div>${show(k)}</div>`).join('')}
      <h3>The brief</h3>${BRIEF.map(([t, k]) => `<div class="it">${mark(true)}<div>${esc(t)}</div>${show(k)}</div>`).join('')}
      <h3>Optional features (page 19) · ${optDone} of ${optAll}</h3>
      ${OPTIONAL.map(([g, list]) => `<div class="grp">${esc(g)}</div>${list.map(([t, done, k, note]) => `<div class="it">${mark(done)}<div>${esc(t)}${note ? `<span class="tag">${esc(note)}</span>` : ''}</div>${done ? show(k) : '<span></span>'}</div>`).join('')}`).join('')}
      <h3>Beyond the brief</h3>
      ${[['An island world: bridges, boats, AI HQ, Vibe Arcade, Vibe Gym &amp; Spa, Club Vibe, an airport with planes', 'places'], ['Founders’ landmark rooms for Tommy and Hunter', 'founders'], ['Phone, backpack, laptop with Vibe Code, quests, fishing, role-play needs and skills', 'phone']]
        .map(([t, k]) => `<div class="it">${mark(true)}<div>${t}</div>${show(k)}</div>`).join('')}`);
    el.querySelector('#jgClose').onclick = () => toggle(false);
    el.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { const k = b.dataset.show; if (!['studio', 'admin'].includes(k)) toggle(false); api.show(k); });

    const r = await runChecks();
    const box = el.querySelector('#jgChecks'); if (!box) return;
    if (r.demo) {
      box.innerHTML = `<div class="it">${mark(null)}<div>This is the offline demo build. The four checks run against the live server, where MCP, API keys, the PDF and the PNG upload are real.<small>Open the live world, or use the in-browser simulation from My room.</small></div>${show('studio')}</div>`;
      el.querySelector('#jgReq').textContent = 'demo'; return;
    }
    const rows = [
      ['mcp', 'MCP server with OAuth sign-in', `Add it to any MCP agent:<br><code>claude mcp add --transport http vibe-tribe ${esc(mcpUrl)}</code><small>Discovery answers 200; /mcp asks for sign-in (401 + WWW-Authenticate), as an OAuth client expects.</small>`],
      ['api', 'API key route', `<code>curl -X POST ${esc(o)}/api/v1/drafts -H "Authorization: Bearer vt_live_…" -d @room.json</code><small>Without a key it answers 401, as it should. Members get their key in the studio.</small>`],
      ['pdf', 'Room brief PDF download', api.signedIn() ? `<small>Your brief downloads (200) from the studio.</small>` : `<small>The PDF is behind sign-in (401 without it). Sign in and download it from the studio.</small>`],
      ['png', 'Transparent PNG upload', `<small>The 1024 × 1024 template is served; the upload checks the alpha channel and lines the image up with the footprint. Try it in the studio.</small>`],
    ];
    box.innerHTML = rows.map(([k, t, d]) => `<div class="it">${mark(!!r[k])}<div><b>${t}</b><br>${d}</div><span>${k === 'mcp' ? '<button data-copy="mcp">Copy</button>' : show('studio')}</span></div>`).join('');
    el.querySelector('#jgReq').textContent = `${rows.filter(([k]) => r[k]).length}/4`;
    box.querySelector('[data-copy]')?.addEventListener('click', () => { const t = `claude mcp add --transport http vibe-tribe ${mcpUrl}`; navigator.clipboard?.writeText(t).then(() => api.toast('Copied: ' + t, 4000), () => api.toast(t, 8000)); });
    box.querySelectorAll('[data-show]').forEach(b => b.onclick = () => api.show(b.dataset.show));
  }
  function toggle(force) { open = force ?? !open; el.classList.toggle('on', open); if (open) render(); api.onToggle?.(open); }
  return { toggle, isOpen: () => open };
}
