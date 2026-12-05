// How a room joins the world (brief p.6 and p.9):
//   member builds a private draft (form, agent JSON via MCP/API, or PDF brief + transparent PNG)
//   -> simulated one-time $10 listing -> submit -> admin approval queue
//   -> approved: the room grows onto an open edge. Edits go back through review while
//      visitors keep seeing the last approved version.
// State lives in localStorage here; the same JSON contract is what an MCP/API backend stores.
import { STYLES } from './rooms.js';
import { BUILDING_STYLES } from './themes.js';

export const YARD_PROPS = ['whiteboard', 'desk_corner', 'rocket', 'landing_pad', 'satellite_dish', 'video_camera', 'tripod', 'tv_modern', 'lamp_floor',
  'dumbbell', 'water_bottle', 'fridge_small', 'market_stall', 'bench', 'arcade_machine', 'vending_machine', 'prize_wheel', 'stopwatch', 'alarm_clock',
  'tomato', 'tree', 'tree_autumn', 'tree_small', 'bush', 'potted_plant', 'easel', 'picture_large', 'desk', 'laptop', 'computer_screen',
  'coffee_machine', 'column', 'bookcase', 'book_set', 'rock', 'desk_phone', 'speaker', 'car_sedan'];
const SLOTS = { shell: [[-4.5, 2.4], [-1.5, 2.6], [1.6, 2.4], [-4.8, 5.4], [-1.8, 5.6], [0.9, 5.8]], house: [[-1.6, 5.6], [1.4, 6.0], [-5.8, 6.4]] };
const MAX_PNG = 1.5e6;

export function createFlow(ctx) {
  const { store, toast, byId, nextFreeCell, onChange, travel, playerLook } = ctx;
  const reg = store.get('vt-registry-v1', null) || { rooms: [] };
  const save = () => { store.set('vt-registry-v1', reg); onChange(); };
  const uid = () => Math.random().toString(36).slice(2, 9);

  // ------------------------------------------------------------ validation (shared by every route)
  function validate(input, base = {}) {
    const errors = [];
    const r = { ...base, ...input };
    r.name = String(r.name || '').trim().slice(0, 40); if (!r.name) errors.push('name is required');
    r.tagline = String(r.tagline || '').slice(0, 90);
    r.about = String(r.about || '').slice(0, 400);
    r.owner = String(r.owner || 'Owner').slice(0, 40);
    r.who = String(r.who || r.owner).slice(0, 80);
    if (!/^#[0-9a-f]{6}$/i.test(r.color || '')) r.color = '#2fb6a3';
    if (!STYLES.some(([id]) => id === r.style)) r.style = 'house';
    if (!BUILDING_STYLES.includes(r.building)) r.building = 'auto';
    const url = String(r.cta?.[1] || r.website || '');
    r.cta = [String(r.cta?.[0] || 'Visit').slice(0, 30), /^https?:\/\//.test(url) ? url : ''];
    r.facts = Array.isArray(r.facts) ? r.facts.slice(0, 4).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 60)]) : [];
    r.props = (Array.isArray(r.props) ? r.props : []).filter(p => Array.isArray(p) && byId[p[0]]).slice(0, 12)
      .map(([id, x = 0, z = 3, rot = 0, y = 0, s = 1]) => [id, clamp(+x, -6.2, 6.2), clamp(+z, -6.2, 6.6), +rot || 0, clamp(+y, 0, 3), clamp(+s, 0.3, 3)]);
    if (r.png && (!/^data:image\/png;base64,/.test(r.png) || r.png.length > MAX_PNG)) { errors.push('png must be a transparent PNG data URL under 1.5 MB'); delete r.png; }
    r.avatar = r.avatar || 'visitor_a';
    return { ok: !errors.length, room: r, errors };
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, isFinite(v) ? v : 0));
  function autoLayout(style, ids) {
    const slots = SLOTS[style === 'house' ? 'house' : 'shell'];
    return ids.slice(0, slots.length).map((id, i) => [id, slots[i][0], slots[i][1], 0, id === 'rocket' ? 0 : 0, 1]);
  }

  // ------------------------------------------------------------ your room (always exists, starts as a private draft)
  let mine = reg.rooms.find(e => e.mine);
  if (!mine) {
    const room = validate({ id: 'my-room', name: 'My Room', tagline: 'What I make, in one sentence.', about: 'Tell visitors the story: who it is for, what problem it solves, what it costs.',
      owner: 'You', color: '#2fb6a3', style: 'house', props: autoLayout('house', ['potted_plant', 'bench', 'tree_small']), cta: ['Visit my site', ''] }).room;
    mine = { id: 'my-room', mine: true, route: 'form', status: 'draft', data: room, approvedData: null, cell: nextFreeCell(), paid: false, note: '' };
    reg.rooms.push(mine); store.set('vt-registry-v1', reg);
  }
  function updateMine(patch, route = 'form') {
    const v = validate(patch, mine.data);
    if (!v.ok) { toast('Not saved: ' + v.errors.join(', ')); return false; }
    mine.data = { ...v.room, id: 'my-room' }; mine.route = route;
    if (mine.status !== 'pending') mine.status = mine.approvedData ? 'edited' : 'draft';
    save(); return true;
  }

  // ------------------------------------------------------------ public API (what an MCP/API backend would call)
  const api = {
    schema: { name: 'string (required)', tagline: 'string', about: 'string', owner: 'string', who: 'string', color: '#rrggbb',
      style: STYLES.map(s => s[0]).join(' | '), building: 'auto | ' + BUILDING_STYLES.join(' | ') + ' (the HQ shell; same footprint for all)', props: '[[propId, x, z, rotDeg, y, scale], ...] x,z in metres inside the 14 x 14 plot, +z faces the street',
      cta: '[label, https://url]', facts: '[[label, value], ...]', png: 'data:image/png;base64,... (transparent, < 1.5 MB)', avatar: 'character id' },
    submitRoom(json, route = 'api') {
      const v = validate(typeof json === 'string' ? JSON.parse(json) : json);
      if (!v.ok) return { ok: false, errors: v.errors };
      const e = { id: 'r-' + uid(), mine: false, route, status: 'pending', data: { ...v.room }, approvedData: null, cell: null, paid: true, note: '', submittedAt: Date.now() };
      e.data.id = e.id; reg.rooms.push(e); save();
      return { ok: true, id: e.id, status: 'private draft, waiting for admin approval' };
    },
    updateMyRoom: (json, route = 'api') => updateMine(typeof json === 'string' ? JSON.parse(json) : json, route),
    rooms: () => reg.rooms.map(e => ({ id: e.id, name: e.data.name, status: e.status, route: e.route })),
  };
  window.VibeTribe = api;

  // ------------------------------------------------------------ admin actions
  function approve(e) {
    if (!e.cell) e.cell = nextFreeCell();
    e.status = 'approved'; e.note = ''; e.approvedData = JSON.parse(JSON.stringify(e.data)); e.approvedAt = Date.now();
    save(); toast(`Approved. ${e.data.name} just moved in. Say hello!`); renderAdmin(); renderMine();
    ctx.onGrow?.(e);
  }
  function sendBack(e, note) { e.status = 'returned'; e.note = note || 'Please revise.'; save(); renderAdmin(); renderMine(); toast(`Sent back to ${e.data.name} with a note.`); }
  function preview(e) {
    if (!e.cell) { e.cell = nextFreeCell(); save(); }
    travel(e); toast('Previewing the draft on its plot. Visitors can’t see it until you approve it.');
  }

  // ------------------------------------------------------------ UI
  const css = document.createElement('style');
  css.textContent = `
  .drawer{position:fixed;top:64px;right:14px;bottom:14px;width:min(380px,calc(100vw - 28px));background:#12171f;color:#F4F1E9;border:1px solid rgba(244,241,233,.18);
    border-radius:12px;display:none;flex-direction:column;z-index:5;touch-action:pan-y;user-select:text}
  .drawer header{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid rgba(244,241,233,.12)}
  .drawer header h3{margin:0;font-size:15px}.drawer header .x{margin-left:auto}
  .drawer .body{overflow:auto;padding:12px 14px;display:grid;gap:10px}
  .drawer label{display:grid;gap:4px;font-size:12px;color:#aeb7c1}
  .drawer input,.drawer textarea,.drawer select{font:inherit;font-size:13px;color:#F4F1E9;background:#1a212b;border:1px solid rgba(244,241,233,.16);border-radius:6px;padding:7px 8px}
  .drawer textarea{min-height:64px;resize:vertical}
  .drawer .chips{display:flex;flex-wrap:wrap;gap:4px}.drawer .chips button{font-size:11.5px;padding:4px 7px}
  .drawer .row{display:flex;gap:6px;flex-wrap:wrap}.drawer .primary{background:#F2C06B;color:#1a1408;border-color:#F2C06B;font-weight:650}
  .badge{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:4px;border:1px solid currentColor}
  .st-draft{color:#aeb7c1}.st-pending{color:#F2C06B}.st-approved{color:#72C6BD}.st-returned{color:#ff8a7a}.st-edited{color:#F2C06B}
  .drawer .note{font-size:12.5px;background:#2a1b1b;border:1px solid #6b3b35;border-radius:6px;padding:7px 9px}
  .drawer .sub{font-size:12px;color:#8d97a2;line-height:1.45}
  .q{border:1px solid rgba(244,241,233,.12);border-radius:8px;padding:9px 10px;display:grid;gap:6px}
  .q b{font-size:14px}.q .meta{font-size:12px;color:#aeb7c1}`;
  document.head.appendChild(css);
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };

  // ---- My room drawer
  const my = el(`<div class="drawer" id="myRoomPanel"><header><h3>My room</h3><span id="mrStatus"></span><button class="x" data-close>×</button></header><div class="body">
    <div id="mrNote"></div>
    <label>Business name<input id="mrName" maxlength="40"></label>
    <label>One-line pitch<input id="mrTag" maxlength="90"></label>
    <label>Story (who it's for, the problem, price)<textarea id="mrAbout" maxlength="400"></textarea></label>
    <div class="row"><label style="flex:1">Your name<input id="mrOwner" maxlength="40"></label><label style="flex:1">Country / city<input id="mrWho" maxlength="80"></label></div>
    <div class="row"><label style="flex:2">Website<input id="mrUrl" placeholder="https://"></label><label style="flex:1">Button<input id="mrCta" maxlength="30"></label></div>
    <div class="row"><label>Colour<input id="mrColor" type="color" style="padding:2px;height:34px;width:60px"></label><label style="flex:1">Building<select id="mrStyle"></select></label><label style="flex:1">HQ style<select id="mrBuilding"></select></label></div>
    <label>Yard props <span class="sub">(up to 6 for shops, 3 for the house)</span><div class="chips" id="mrProps"></div></label>
    <div class="row"><button id="mrSave">Save draft</button><button id="mrPay"></button><button class="primary" id="mrSubmit">Submit for review</button></div>
    <div class="row"><button id="mrGo">Go to my room</button></div>
    <hr style="border:0;border-top:1px solid rgba(244,241,233,.12);width:100%">
    <b style="font-size:13px">Let an agent build it</b>
    <div class="sub">Connect any MCP agent (Claude Code, Codex, Gemini CLI) or use an API key: it sends the same JSON as below and the result lands here as a private draft. Or download the art brief, have your agent draw the room, and upload its transparent PNG.</div>
    <div class="row"><button id="mrPdf">Download room brief (PDF)</button><button id="mrCopy">Copy room JSON</button></div>
    <label>Paste JSON from your agent<textarea id="mrJson" placeholder='{"name":"…","tagline":"…","style":"house_kk_c","props":[["video_camera",-1,4,180,1.2]]}'></textarea></label>
    <div class="row"><button id="mrApply">Apply JSON as draft</button><label class="sub" style="display:flex;gap:6px;align-items:center"><input type="file" id="mrPng" accept="image/png" hidden><button id="mrPngBtn">Upload transparent PNG</button></label><button id="mrPngClear">Remove PNG</button></div>
  </div></div>`);
  document.body.appendChild(my);
  const $ = id => my.querySelector('#' + id);
  STYLES.forEach(([id, n]) => $('mrStyle').append(new Option(n, id)));
  ['auto', ...BUILDING_STYLES].forEach(id => $('mrBuilding').append(new Option(id, id)));
  let picked = [];
  YARD_PROPS.forEach(id => { const b = document.createElement('button'); b.textContent = id.replace(/_/g, ' '); b.dataset.id = id;
    b.onclick = () => { picked = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id].slice(-6); markProps(); }; $('mrProps').appendChild(b); });
  function markProps() { [...$('mrProps').children].forEach(b => b.setAttribute('aria-pressed', picked.includes(b.dataset.id))); }
  function readForm() {
    const style = $('mrStyle').value;
    const max = style === 'house' ? 3 : 6;
    return { name: $('mrName').value, tagline: $('mrTag').value, about: $('mrAbout').value, owner: $('mrOwner').value, who: $('mrWho').value,
      color: $('mrColor').value, style, building: $('mrBuilding').value, cta: [$('mrCta').value || 'Visit', $('mrUrl').value], props: autoLayout(style, picked.slice(0, max)), avatar: playerLook() };
  }
  const label = { draft: 'Private draft', pending: 'Waiting for approval', approved: 'Live', returned: 'Sent back', edited: 'Edited · not submitted' };
  function renderMine() {
    const d = mine.data;
    $('mrStatus').innerHTML = `<span class="badge st-${mine.status}">${label[mine.status]}</span>`;
    $('mrNote').innerHTML = mine.status === 'returned' ? `<div class="note"><b>Admin note:</b> ${escape(mine.note)}</div>`
      : mine.status === 'edited' || (mine.status === 'pending' && mine.approvedData) ? '<div class="sub">Visitors keep seeing your last approved version until the edit is approved.</div>' : '';
    $('mrName').value = d.name; $('mrTag').value = d.tagline; $('mrAbout').value = d.about; $('mrOwner').value = d.owner; $('mrWho').value = d.who;
    $('mrUrl').value = d.cta[1]; $('mrCta').value = d.cta[0]; $('mrColor').value = d.color; $('mrStyle').value = d.style; $('mrBuilding').value = d.building || 'auto';
    picked = d.props.map(p => p[0]); markProps();
    $('mrPay').textContent = mine.paid ? 'Listing paid ✓' : 'Pay $10 listing (simulated)'; $('mrPay').disabled = mine.paid;
    $('mrSubmit').disabled = mine.status === 'pending' || mine.status === 'approved';
    $('mrPngClear').style.display = d.png ? '' : 'none';
  }
  const escape = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('mrSave').onclick = () => { if (updateMine(readForm())) toast('Draft saved. Only you can see it.'); renderMine(); };
  $('mrPay').onclick = () => { mine.paid = true; save(); renderMine(); toast('Payment simulated: one-time $10 listing.'); };
  $('mrSubmit').onclick = () => {
    if (!mine.paid) return toast('Pay the one-time $10 listing first (simulated).');
    if (!updateMine(readForm())) return;
    mine.status = 'pending'; mine.submittedAt = Date.now(); save(); renderMine(); renderAdmin();
    toast('Submitted. An admin will approve it or send it back with a note.');
  };
  $('mrGo').onclick = () => travel(mine);
  $('mrCopy').onclick = async () => { const j = JSON.stringify(mine.data, (k, v) => k === 'png' ? undefined : v, 2); try { await navigator.clipboard.writeText(j); toast('Room JSON copied.'); } catch { $('mrJson').value = j; } };
  $('mrApply').onclick = () => { try { if (updateMine(JSON.parse($('mrJson').value), 'agent-json')) { toast('Agent JSON applied as a private draft.'); renderMine(); } } catch (e) { toast('That is not valid JSON: ' + e.message); } };
  $('mrPngBtn').onclick = () => $('mrPng').click();
  $('mrPngClear').onclick = () => { const d = { ...mine.data }; delete d.png; mine.data = d; mine.status = mine.approvedData ? 'edited' : 'draft'; save(); renderMine(); };
  $('mrPng').onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'), k = Math.min(1, 1024 / Math.max(img.width, img.height));
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        const x = cv.getContext('2d'); x.drawImage(img, 0, 0, cv.width, cv.height);
        const px = x.getImageData(0, 0, cv.width, cv.height).data; let clear = 0;
        for (let i = 3; i < px.length; i += 4 * 7) if (px[i] < 250) clear++;
        if (!clear) return toast('That PNG has no transparency. Export it with a transparent background.');
        if (updateMine({ png: cv.toDataURL('image/png') }, 'png-upload')) { toast('PNG uploaded to your draft.'); renderMine(); }
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file); e.target.value = '';
  };
  $('mrPdf').onclick = () => downloadBrief();

  // ---- Admin drawer
  const ad = el(`<div class="drawer" id="adminPanel"><header><h3>Admin · approval queue</h3><button class="x" data-close>×</button></header><div class="body">
    <div class="sub">Preview each room on its plot, then approve it to place it on the map or send it back with a note. Approved rooms always attach to an open edge.</div>
    <div id="adQueue" style="display:grid;gap:8px"></div>
    <hr style="border:0;border-top:1px solid rgba(244,241,233,.12);width:100%">
    <b style="font-size:13px">Test an agent submission</b>
    <div class="sub">Paste room JSON as if it came in through MCP or an API key. It arrives as a private draft in the queue.</div>
    <textarea id="adJson" placeholder='{"name":"Test Bakery","tagline":"Sourdough by bike","color":"#e9784a","style":"house_kk_g","props":[["market_stall",-3,3]]}'></textarea>
    <button id="adSubmit">Submit as agent</button>
  </div></div>`);
  document.body.appendChild(ad);
  const A = id => ad.querySelector('#' + id);
  A('adSubmit').onclick = () => { try { const r = api.submitRoom(A('adJson').value, 'mcp'); toast(r.ok ? 'Draft received from the agent.' : 'Rejected: ' + r.errors.join(', ')); if (r.ok) A('adJson').value = ''; } catch (e) { toast('Invalid JSON: ' + e.message); } };
  function renderAdmin() {
    const items = [...reg.rooms].sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0));
    A('adQueue').innerHTML = items.length ? '' : '<div class="sub">Nothing waiting.</div>';
    for (const e of items) {
      const q = el(`<div class="q"><div><b>${escape(e.data.name)}</b> <span class="badge st-${e.status}">${label[e.status]}</span></div>
        <div class="meta">${escape(e.data.tagline || '')}<br>Route: ${e.route}${e.mine ? ' · your room' : ''}${e.note ? ' · note: ' + escape(e.note) : ''}</div>
        <div class="row"><button data-a="preview">Preview</button><button class="primary" data-a="approve">Approve</button><button data-a="back">Send back</button></div></div>`);
      q.querySelector('[data-a=preview]').onclick = () => preview(e);
      q.querySelector('[data-a=approve]').onclick = () => approve(e);
      q.querySelector('[data-a=back]').onclick = () => { const n = prompt('Note for the owner:', 'Please add a price and a dated customer count.'); if (n !== null) sendBack(e, n); };
      if (e.status === 'approved') q.querySelector('[data-a=approve]').disabled = true;
      A('adQueue').appendChild(q);
    }
  }
  for (const d of [my, ad]) d.querySelector('[data-close]').onclick = () => { d.style.display = 'none'; };
  function open(which) {
    const d = which === 'admin' ? ad : my, other = which === 'admin' ? my : ad;
    other.style.display = 'none'; d.style.display = d.style.display === 'flex' ? 'none' : 'flex';
    renderMine(); renderAdmin();
  }

  // ---- the art brief an agent can read (route 3)
  async function downloadBrief() {
    if (!window.jspdf) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 56; const line = (t, size = 10.5, gap = 15, style = 'normal') => { doc.setFont('helvetica', style); doc.setFontSize(size); for (const l of doc.splitTextToSize(t, 480)) { if (y > 790) { doc.addPage(); y = 56; } doc.text(l, 56, y); y += gap; } };
    line('Vibe Tribe · Room brief for your agent', 18, 26, 'bold');
    line(`Room: ${mine.data.name}   ·   generated ${new Date().toISOString().slice(0, 10)}`, 10, 22);
    line('1. The footprint (same for every room)', 13, 20, 'bold');
    line('One square plot, 14 x 14 m, on a 20 m grid with 6 m streets. +z is the front: it faces the street that leads to Tribe Center. The building sits in the back half (z from -7 to about 0); the yard is the front half (z from 1 to 6.5). The mainframe kiosk stands at (5.2, 3.2) and the owner at (3.7, 4.4): keep those clear. Units are metres, y is up. Light comes from the upper left.');
    line('2. Route A/B: send JSON (MCP tool or API key)', 13, 20, 'bold');
    line('Fields: ' + Object.entries(api.schema).map(([k, v]) => `${k}: ${v}`).join('; '));
    line('Building styles: ' + STYLES.map(([id, n]) => `${id} (${n})`).join(', '));
    line('HQ style (building): auto, ' + BUILDING_STYLES.join(', ') + '. Every style has the same footprint, camera and light; only the outside changes.');
    line('Yard props (id: width x height x depth m): ' + YARD_PROPS.map(id => `${id} ${byId[id].size_m.map(v => v.toFixed(1)).join('x')}`).join(', '));
    line('Example: ' + JSON.stringify({ name: 'TOMMYYIPXYZ', tagline: 'Live AI builds on YouTube', color: '#e8473f', style: 'house_kk_c', props: [['tv_modern', -3, 2.2, 0, 0, 1.4], ['tripod', -1, 4.2], ['video_camera', -1, 4.2, 180, 1.2]], cta: ['Watch the channel', 'https://youtube.com/@TOMMYYIPXYZ'] }));
    line('3. Route C: draw it and upload a transparent PNG', 13, 20, 'bold');
    line('Draw the room as seen from the front-right at 30 degrees (floor edges run 2 px across for every 1 px up), light from the upper left, palette canvas #10151D, outline #F4F1E9, signs #F2C06B, active screens #72C6BD, shadows #566675. Include a sign with the business name and a computer visitors can tap. Export a PNG with a transparent background, at most 1024 px. It stands in the yard as a cut-out.');
    line('4. What happens next', 13, 20, 'bold');
    line('Every route creates a private draft. Pay the one-time $10 listing, submit, and an admin approves it (it then attaches to an open edge of the map) or sends it back with a note. Later edits go through the same review; visitors keep seeing the last approved version.');
    doc.save('vibe-tribe-room-brief.pdf');
  }

  return { reg, open, mine: () => mine, renderMine, renderAdmin, validate, api };
}
