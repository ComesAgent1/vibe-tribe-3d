// More for every project, from the brief's optional features: a playable demo inside the room, an
// audio introduction (the profile read aloud, or your own recording for your room), milestones from
// real events, visitor testimonials, availability, follow, a weekly room meetup with RSVP, and public
// collections shared by a link anyone can open. Nothing here invents facts about the real projects:
// demos are labelled as demos made for Vibe Tribe, testimonials come from visitors, milestones come
// from what actually happened. Personal state lives in this browser.

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100003, 7);

// ------------------------------------------------------------------ demos (each runs in a sandboxed iframe)
const BASE = c => `<style>*{box-sizing:border-box}body{margin:0;font:15px/1.45 system-ui,sans-serif;background:#10151D;color:#eef1f4;min-height:100vh;padding:18px}
h1{font-size:19px;margin:0 0 4px}p.m{color:#8b96a3;margin:0 0 14px;font-size:13px}button{font:inherit;border:0;border-radius:10px;padding:9px 14px;background:${c};color:#fff;cursor:pointer}
button.g{background:#232c38}input,textarea{font:inherit;color:#fff;background:#1a212b;border:1px solid #2c3644;border-radius:10px;padding:9px 11px}.card{background:#18202a;border-radius:14px;padding:14px}</style>`;
export const DEMOS = {
  colateral: { title: 'A shared canvas', html: c => `${BASE(c)}<h1>Shared canvas</h1><p class="m">Click the board to add a note, drag notes around. One canvas for scattered ideas.</p>
<div id="b" style="position:relative;height:300px;border-radius:14px;background:#18202a;background-image:radial-gradient(#2c3644 1px,transparent 1px);background-size:18px 18px;overflow:hidden"></div>
<script>const b=document.getElementById('b');let n=0;const cols=['${c}','#F2C06B','#ff7cc0','#8a6cf0'];
function note(x,y,t){const d=document.createElement('div');d.contentEditable=true;d.textContent=t||'New idea';d.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:120px;min-height:70px;padding:8px;border-radius:8px;color:#10151D;font-size:13px;cursor:move;box-shadow:0 6px 16px rgba(0,0,0,.35);background:'+cols[n++%4];
let dx=0,dy=0,drag=false;d.onpointerdown=e=>{if(e.target!==d)return;drag=true;dx=e.offsetX;dy=e.offsetY;d.setPointerCapture(e.pointerId)};d.onpointermove=e=>{if(!drag)return;const r=b.getBoundingClientRect();d.style.left=(e.clientX-r.left-dx)+'px';d.style.top=(e.clientY-r.top-dy)+'px'};d.onpointerup=()=>drag=false;b.appendChild(d);return d}
note(20,20,'Notes, files and chats');note(170,60,'all on one canvas');note(60,150,'Build it live');b.onclick=e=>{if(e.target===b)note(e.offsetX-60,e.offsetY-35).focus()};</script>` },
  breezedeploy: { title: 'Deploy from a chat command', html: c => `${BASE(c)}<h1>Deploy from chat</h1><p class="m">Type a deploy command. This is a pretend build, nothing is uploaded.</p>
<div class="card" id="log" style="font:13px/1.6 ui-monospace,monospace;height:220px;overflow:auto;white-space:pre-wrap"></div>
<form id="f" style="display:flex;gap:8px;margin-top:10px"><input id="i" style="flex:1" value="/deploy my-app"><button>Send</button></form>
<script>const log=document.getElementById('log');const say=(t,c)=>{const d=document.createElement('div');d.textContent=t;if(c)d.style.color=c;log.appendChild(d);log.scrollTop=1e9};
document.getElementById('f').onsubmit=e=>{e.preventDefault();const v=document.getElementById('i').value.trim();const app=(v.split(' ')[1]||'my-app').replace(/[^a-z0-9-]/gi,'');say('> '+v,'#F2C06B');
['Cloning '+app+'…','Installing dependencies…','Building…','Running checks… 12 passed','Uploading…'].forEach((t,k)=>setTimeout(()=>say(t),400+k*600));setTimeout(()=>say('Live (demo): https://'+app+'.example','${c}'),3600)};</script>` },
  tommyyipxyz: { title: 'Watch a build', html: c => `${BASE(c)}<h1>Live build replay</h1><p class="m">A pretend replay: from first prompt to a working app, fixes included.</p>
<div class="card" style="padding:0;overflow:hidden"><div id="s" style="height:180px;display:grid;place-items:center;background:#0b0f15;font:14px ui-monospace,monospace;color:#9ff7e9;padding:16px;text-align:center"></div>
<div style="display:flex;gap:10px;align-items:center;padding:10px"><button id="p">▶ Play</button><div style="flex:1;height:6px;background:#232c38;border-radius:3px"><i id="bar" style="display:block;height:100%;width:0;background:${c};border-radius:3px"></i></div><span id="tm" style="font-size:13px;color:#8b96a3">0:00</span></div></div>
<script>const steps=['Prompt: build me a habit tracker','Agent scaffolds the app','Error: date is undefined','Fix: parse dates in UTC','Tests pass','Shipped. That is the build.'];let t=0,iv=null;const s=document.getElementById('s');s.textContent=steps[0];
document.getElementById('p').onclick=()=>{if(iv){clearInterval(iv);iv=null;document.getElementById('p').textContent='▶ Play';return}document.getElementById('p').textContent='❚❚ Pause';iv=setInterval(()=>{t=Math.min(60,t+1);document.getElementById('bar').style.width=(t/60*100)+'%';document.getElementById('tm').textContent='0:'+String(t).padStart(2,'0');s.textContent=steps[Math.min(steps.length-1,Math.floor(t/10))];if(t>=60){clearInterval(iv);iv=null}},250)};</script>` },
  vital: { title: 'Track water, food and workouts', html: c => `${BASE(c)}<h1>Today</h1><p class="m">Tap to log. Water, food and workouts in one place.</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${['Water', 'Meals', 'Workouts'].map((k, i) => `<div class="card" style="text-align:center"><svg viewBox="0 0 40 40" width="80"><circle cx="20" cy="20" r="16" fill="none" stroke="#232c38" stroke-width="5"/><circle id="r${i}" cx="20" cy="20" r="16" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="100.5" stroke-dashoffset="100.5" transform="rotate(-90 20 20)"/></svg><div><b id="v${i}">0</b> / ${[8, 3, 1][i]}</div><small style="color:#8b96a3">${k}</small><br><button style="margin-top:8px" onclick="add(${i})">+1</button></div>`).join('')}</div>
<script>const goal=[8,3,1],v=[0,0,0];function add(i){v[i]=Math.min(goal[i],v[i]+1);document.getElementById('v'+i).textContent=v[i];document.getElementById('r'+i).style.strokeDashoffset=100.5*(1-v[i]/goal[i])}</script>` },
  dollarvibeclub: { title: 'The community square', html: c => `${BASE(c)}<h1>Vibe Club square</h1><p class="m">Post what you are shipping today. (Demo: posts stay in this window.)</p>
<form id="f" style="display:flex;gap:8px"><input id="i" style="flex:1" placeholder="I shipped…"><button>Post</button></form><div id="l" style="display:grid;gap:8px;margin-top:12px"></div>
<script>const l=document.getElementById('l');function post(t,who){const d=document.createElement('div');d.className='card';d.innerHTML='<b></b><div></div>';d.querySelector('b').textContent=who;d.querySelector('div').textContent=t;l.prepend(d)}
post('Welcome to the square. Say what you are building.','Vibe Club');document.getElementById('f').onsubmit=e=>{e.preventDefault();const v=document.getElementById('i').value.trim();if(v){post(v,'You');document.getElementById('i').value=''}};</script>` },
  'b2g-pomodoro': { title: 'A focus timer in painted scenery', html: c => `${BASE(c)}<h1>Focus</h1><p class="m">The sun crosses the hills while you focus.</p>
<canvas id="cv" width="520" height="200" style="width:100%;border-radius:14px"></canvas><p style="display:flex;gap:10px;align-items:center"><button id="go">Start 25:00</button><b id="t" style="font-size:22px">25:00</b></p>
<script>const cv=document.getElementById('cv'),x=cv.getContext('2d');let left=1500,iv=null;function draw(){const u=1-left/1500;const g=x.createLinearGradient(0,0,0,200);g.addColorStop(0,u<.8?'#9fd8f2':'#f2a36b');g.addColorStop(1,'#f6e7c8');x.fillStyle=g;x.fillRect(0,0,520,200);
x.fillStyle='#F2C06B';x.beginPath();x.arc(40+u*440,140-Math.sin(u*Math.PI)*110,18,0,7);x.fill();[[ '#7fb66b',150],['#5f9f4e',170]].forEach(([col,h],k)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,200);for(let i=0;i<=520;i+=10)x.lineTo(i,h-Math.sin(i/60+k*2)*18);x.lineTo(520,200);x.fill()});
document.getElementById('t').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')}draw();
document.getElementById('go').onclick=()=>{if(iv){clearInterval(iv);iv=null;return}iv=setInterval(()=>{left=Math.max(0,left-5);draw();if(!left){clearInterval(iv);document.getElementById('t').textContent='Break!'}},100)};</script>` },
  novafront: { title: 'Book a freelancer', html: c => `${BASE(c)}<h1>Book a call</h1><p class="m">Pick a time. (Demo: no real booking is made.)</p>
<div id="d" style="display:flex;gap:8px;flex-wrap:wrap"></div><div id="s" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px"></div><p id="ok" style="color:${c}"></p>
<script>const days=['Mon','Tue','Wed','Thu','Fri'];let day=0;const d=document.getElementById('d'),s=document.getElementById('s');
days.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.className=i?'g':'';b.onclick=()=>{day=i;[...d.children].forEach((x,k)=>x.className=k===i?'':'g');slots()};d.appendChild(b)});
function slots(){s.innerHTML='';['09:00','10:30','13:00','14:30','16:00','17:30'].forEach(t=>{const b=document.createElement('button');b.className='g';b.textContent=t;b.onclick=()=>{document.getElementById('ok').textContent='Booked: '+days[day]+' at '+t+'. A confirmation would go to your email.'};s.appendChild(b)})}slots();</script>` },
  'hey-quad': { title: 'An AI receptionist', html: c => `${BASE(c)}<h1>Call the front desk</h1><p class="m">Ask about hours, prices or booking. (Demo answers, no real call.)</p>
<div class="card" id="l" style="height:220px;overflow:auto;display:grid;gap:8px;align-content:start"></div><form id="f" style="display:flex;gap:8px;margin-top:10px"><input id="i" style="flex:1" placeholder="What are your hours?"><button>Ask</button></form>
<script>const l=document.getElementById('l');const say=(t,me)=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='padding:8px 11px;border-radius:12px;max-width:85%;'+(me?'justify-self:end;background:${c}':'background:#232c38');l.appendChild(d);l.scrollTop=1e9};
say('Thanks for calling. How can I help?');document.getElementById('f').onsubmit=e=>{e.preventDefault();const q=document.getElementById('i').value.trim().toLowerCase();if(!q)return;say(document.getElementById('i').value,true);document.getElementById('i').value='';
const a=/hour|open|close/.test(q)?'We are open Monday to Friday, 9 to 6.':/price|cost|how much/.test(q)?'Plans start with a free trial. I can send you the pricing page.':/book|appoint|meeting|call/.test(q)?'I can book you in. Does tomorrow at 10 work?':'I will pass that to the team and they will call you back today.';setTimeout(()=>say(a),600)};</script>` },
  yiplabs: { title: 'Build a page', html: c => `${BASE(c)}<h1>Page builder</h1><p class="m">Add blocks and watch the page update, the way a custom site comes together.</p>
<p style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="add('h')">+ Heading</button><button onclick="add('p')" class="g">+ Text</button><button onclick="add('b')" class="g">+ Button</button><button onclick="add('i')" class="g">+ Image</button></p>
<div id="pg" style="background:#fff;color:#1b2027;border-radius:12px;min-height:200px;padding:18px"></div>
<script>const pg=document.getElementById('pg');function add(k){const el=k==='h'?Object.assign(document.createElement('h2'),{textContent:'Your headline'}):k==='p'?Object.assign(document.createElement('p'),{textContent:'A line about what you do and who it is for.'}):k==='b'?Object.assign(document.createElement('button'),{textContent:'Get in touch'}):Object.assign(document.createElement('div'),{style:'height:90px;border-radius:10px;background:linear-gradient(135deg,${c},#F2C06B)'});if(k==='h'||k==='p')el.contentEditable=true;el.style.margin='8px 0';pg.appendChild(el)}add('h');add('p');</script>` },
  vestige: { title: 'Read or hear a story', html: c => `${BASE(c)}<h1>The lighthouse keeper</h1><p class="m">A short story told in pages. Press Listen to hear it.</p>
<div class="card" id="pg" style="min-height:150px;font-size:16px;line-height:1.6"></div><p style="display:flex;gap:8px"><button class="g" id="pv">‹ Back</button><button class="g" id="nx">Next ›</button><button id="ls">Listen</button></p>
<script>const P=['Long ago, a keeper lit a lamp on a rock in the sea, and ships found their way home.','One winter the oil ran out. The keeper burned his chairs, then his table, then his boat.','On the last night, the town rowed out with lamps of their own, and the rock shone brighter than ever.','Since then, every island keeps one light burning for its neighbours.'];let i=0;const show=()=>{document.getElementById('pg').textContent=P[i]};show();
document.getElementById('nx').onclick=()=>{i=Math.min(P.length-1,i+1);show()};document.getElementById('pv').onclick=()=>{i=Math.max(0,i-1);show()};document.getElementById('ls').onclick=()=>{try{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(P[i]))}catch(e){}};</script>` },
};

// ------------------------------------------------------------------ the module
export function createProjects({ store, toast, sfx, game }) {
  const KEY = 'vt-projects';
  const save = Object.assign({ follows: {}, rsvps: {}, testimonials: {}, collections: [], intros: {}, demosTried: [] }, store.get(KEY, {}));
  const persist = () => { try { store.set(KEY, save); } catch { toast('Storage is full: your recording was not kept.'); } };

  // weekly meetup at each room, same slot every week: day and hour picked from the room id
  function meetup(r) {
    const h = hash(r.id), day = h % 7, hour = 17 + (h % 4), now = new Date();
    const next = new Date(now); next.setHours(hour, 0, 0, 0);
    next.setDate(now.getDate() + ((day - now.getDay() + 7) % 7));
    if (next.getTime() + 3600e3 < now.getTime()) next.setDate(next.getDate() + 7);
    const live = now >= next && now.getTime() < next.getTime() + 3600e3;
    return { title: `Open room hour at ${r.name}`, at: next.getTime(), live, where: r.name };
  }
  const until = t => { const m = Math.round((t - Date.now()) / 60000); return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.floor(m / 60)} h ${m % 60} min` : `in ${Math.floor(m / 1440)} d ${Math.floor((m % 1440) / 60)} h`; };
  const when = t => new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });

  // audio introduction: your own recording for your room, otherwise the profile read aloud
  let rec = null, current = null;
  function speak(r) {
    stopIntro();
    const own = save.intros[r.id];
    if (own) { current = new Audio(own); current.play().catch(() => {}); return 'recording'; }
    try {
      const u = new SpeechSynthesisUtterance(`${r.name}. ${r.tagline || ''} ${r.about || ''}`.slice(0, 600)); u.rate = 1.02;
      speechSynthesis.cancel(); speechSynthesis.speak(u); current = u; return 'voice';
    } catch { return null; }
  }
  function stopIntro() { try { speechSynthesis.cancel(); } catch {} if (current?.pause) current.pause(); current = null; }
  async function record(id, onState) {
    if (rec) { rec.stop(); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Microphone permission was denied.'); return; }
    const chunks = []; rec = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); const fr = new FileReader(); fr.onload = () => { save.intros[id] = fr.result; persist(); onState('saved'); toast('Your audio introduction is saved.'); }; fr.readAsDataURL(new Blob(chunks, { type: rec.mimeType })); rec = null; };
    rec.start(); onState('recording'); setTimeout(() => rec?.state === 'recording' && rec.stop(), 20000);
  }

  // milestones from real events only
  function milestones(r, d, extra) {
    const m = [];
    if (r.approvedAt) m.push([r.approvedAt, 'Opened on Vibe Tribe']);
    else if (extra.demo) m.push([null, 'One of the first ten rooms around Tribe Center']);
    if (r.profile?.stat?.value) m.push([r.profile.stat.date ? Date.parse(r.profile.stat.date) : null, `${r.profile.stat.value}${r.profile.stat.label ? ' · ' + r.profile.stat.label : ''}`]);
    for (const u of d?.updates || []) m.push([u.created_at, u.text]);
    const tiles = 1 + Math.max(0, Math.floor((extra.net || 0) / 10));
    if (tiles > 1) m.push([null, `${extra.net} net votes: the tower is ${tiles} tiles high`]);
    if (save.follows[r.id]) m.push([save.follows[r.id], 'You started following']);
    return m.sort((a, b) => (b[0] || 0) - (a[0] || 0));
  }

  // collections: a name and a list of room ids, shareable as a link that encodes both
  const encode = c => btoa(unescape(encodeURIComponent(JSON.stringify({ n: c.name, i: c.ids })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = s => { try { const j = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); return { name: String(j.n).slice(0, 40), ids: (j.i || []).map(String).slice(0, 30) }; } catch { return null; } };

  // ---- tabs inside the profile
  function tabs(r, d, ctx) {
    const isMine = ctx.isMine(r), demo = DEMOS[r.id], m = meetup(r), going = !!save.rsvps[r.id];
    const avail = r.profile?.availability || r.availability;
    const story = `<div><h4>Story</h4>${r.about ? `<p style="margin:0;max-width:720px;color:rgba(255,255,255,.86)">${esc(r.about)}</p>` : '<small>No story yet.</small>'}
        <div class="row" style="margin-top:10px"><button id="pjIntro">▶ Play audio introduction</button>${isMine ? `<button id="pjRec">${save.intros[r.id] ? 'Re-record' : '● Record'} your intro (20 s)</button>${save.intros[r.id] ? '<button id="pjRecDel">Remove recording</button>' : ''}` : ''}</div>
        <small style="color:var(--g-muted)">${save.intros[r.id] ? 'Plays the owner\'s own recording.' : 'Read aloud by your browser from this profile.'}</small></div>
      ${avail ? `<div><h4>Availability</h4><span class="pj-badge">${esc(avail)}</span></div>` : ''}
      <div><h4>Milestones</h4><ul class="pj-time">${milestones(r, d, ctx).map(([t, text]) => `<li>${esc(text)}<small>${t ? new Date(t).toLocaleDateString() : ''}</small></li>`).join('') || '<li><small>Milestones appear as the room grows.</small></li>'}</ul></div>`;
    const tests = save.testimonials[r.id] || [];
    const community = `<div><h4>Room meetup</h4><div class="row"><div style="flex:1"><b>${esc(m.title)}</b><br><small>${m.live ? 'Happening now. Walk in and say hi.' : `${when(m.at)} · ${until(m.at)}`}</small></div><button id="pjRsvp" aria-pressed="${going}">${going ? '✓ Going' : 'RSVP'}</button></div></div>
      <div><h4>Testimonials</h4><ul>${tests.map(t => `<li>"${esc(t.text)}"<small>${esc(t.who)} · ${new Date(t.at).toLocaleDateString()}</small></li>`).join('') || `<li><small>No testimonials yet. Used ${esc(r.name)}? Say how it helped.</small></li>`}</ul>
        <div class="row" style="margin-top:8px"><input id="pjTest" maxlength="200" placeholder="How did ${esc(r.name)} help you?"><input id="pjWho" maxlength="40" placeholder="Your name" style="max-width:150px;flex:0 1 150px"><button id="pjTestSend">Add</button></div></div>
      <div><h4>Collections</h4><div class="row"><select id="pjCol" style="font:inherit;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:7px 9px">${save.collections.map((c, i) => `<option value="${i}">${esc(c.name)} (${c.ids.length})</option>`).join('')}<option value="new">New collection…</option></select><input id="pjColName" maxlength="40" placeholder="New collection name" value="Projects I like" style="max-width:190px;flex:0 1 190px;${save.collections.length ? 'display:none' : ''}"><button id="pjColAdd">Add to collection</button></div>
        ${save.collections.length ? `<ul style="margin-top:8px">${save.collections.map((c, i) => `<li>${esc(c.name)} · ${c.ids.length} rooms <a data-colshare="${i}">Copy public link</a> · <a data-colopen="${i}">Open</a></li>`).join('')}</ul>` : ''}</div>`;
    return {
      story, community,
      demo: `<div><h4>${demo ? esc(demo.title) : 'Demo'}</h4>${demo ? `<small style="color:var(--g-muted)">A small playable demo made for Vibe Tribe. ${r.cta?.[1] ? `For the real thing, <a href="${esc(r.cta[1])}" target="_blank" rel="noopener">visit ${esc(r.name)}</a>.` : ''}</small><iframe class="pj-demo" sandbox="allow-scripts" title="${esc(r.name)} demo"></iframe>`
        : `<small>${esc(r.name)} has not added a demo yet.${r.cta?.[1] ? ` <a href="${esc(r.cta[1])}" target="_blank" rel="noopener">Visit the project</a>.` : ''}</small>`}</div>`,
      bind(box, rerender) {
        box.querySelector('#pjIntro')?.addEventListener('click', () => { const how = speak(r); game.event('listen', r.id); if (!how) toast('This browser cannot read aloud.'); });
        box.querySelector('#pjRec')?.addEventListener('click', e => record(r.id, st => { e.target.textContent = st === 'recording' ? '■ Stop recording' : 'Re-record your intro (20 s)'; if (st === 'saved') rerender(); }));
        box.querySelector('#pjRecDel')?.addEventListener('click', () => { delete save.intros[r.id]; persist(); rerender(); });
        box.querySelector('#pjRsvp')?.addEventListener('click', () => {
          if (save.rsvps[r.id]) delete save.rsvps[r.id]; else { save.rsvps[r.id] = { at: m.at, title: m.title, room: r.id }; game.event('rsvp', r.id); toast(`You're going: ${m.title}, ${when(m.at)}. Your phone will remind you.`, 4000); }
          persist(); rerender();
        });
        box.querySelector('#pjTestSend')?.addEventListener('click', () => {
          const text = box.querySelector('#pjTest').value.trim(); if (!text) return;
          (save.testimonials[r.id] ||= []).unshift({ text, who: box.querySelector('#pjWho').value.trim() || 'A visitor', at: Date.now() });
          persist(); game.event('testimonial', r.id); sfx?.quest?.(); rerender();
        });
        box.querySelector('#pjCol')?.addEventListener('change', e => { box.querySelector('#pjColName').style.display = e.target.value === 'new' ? '' : 'none'; });
        box.querySelector('#pjColAdd')?.addEventListener('click', () => {
          const v = box.querySelector('#pjCol').value; let c;
          if (v === 'new') { const name = box.querySelector('#pjColName').value.trim().slice(0, 40) || 'Projects I like'; c = { name, ids: [] }; save.collections.push(c); }
          else c = save.collections[+v];
          if (!c.ids.includes(r.id)) c.ids.push(r.id); persist(); game.event('collection'); toast(`Added ${r.name} to "${c.name}".`); rerender();
        });
        box.querySelectorAll('[data-colshare]').forEach(a => a.onclick = () => { const url = ctx.collectionUrl(encode(save.collections[+a.dataset.colshare])); if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Public link copied. Anyone can open it: ' + url, 6000), () => toast(url, 8000)); else toast(url, 8000); });
        box.querySelectorAll('[data-colopen]').forEach(a => a.onclick = () => ctx.openCollection(save.collections[+a.dataset.colopen]));
      },
      // the demo only starts when its tab is opened
      loadDemo(box) {
        const fr = box.querySelector('iframe.pj-demo');
        if (fr && demo && !fr.srcdoc) { fr.srcdoc = demo.html(r.color || '#2f9c95'); if (!save.demosTried.includes(r.id)) { save.demosTried.push(r.id); persist(); } game.event('demo', r.id); }
      },
    };
  }

  const isFollowing = id => !!save.follows[id];
  function toggleFollow(r) { if (save.follows[r.id]) delete save.follows[r.id]; else { save.follows[r.id] = Date.now(); game.event('follow', r.id); } persist(); return isFollowing(r.id); }
  const following = () => Object.keys(save.follows);
  const rsvps = () => Object.values(save.rsvps).map(v => ({ ...v, at: v.at < Date.now() - 3600e3 ? v.at + 7 * 864e5 * Math.ceil((Date.now() - 3600e3 - v.at) / (7 * 864e5)) : v.at })).sort((a, b) => a.at - b.at);
  // remind about RSVP'd meetups 15 minutes before
  const reminded = new Set();
  setInterval(() => { for (const e of rsvps()) { const m = (e.at - Date.now()) / 60000; const k = e.room + e.at; if (m <= 15 && m > -60 && !reminded.has(k)) { reminded.add(k); toast(`Reminder: ${e.title} starts ${m <= 0 ? 'now' : `in ${Math.ceil(m)} min`}.`, 6000); } } }, 30000);

  return { tabs, speak, stopIntro, isFollowing, toggleFollow, following, rsvps, meetup, until, when, decode, encode };
}
