// Talk to the people in the world. Every NPC carries userData.npc = { kind, name, role, room? };
// walking up and pressing E opens an RPG dialogue box: portrait, name, typed-out lines, numbered
// choices (some of them do things: order a drink, start a workout, check in, open a demo) and a box
// to ask anything, answered by topic. The NPC turns to face you while you talk.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];

const TIPS = [
  'Fish from the beach around Tribe Center: wait for the float to dip, then press E fast.',
  'The planes at Tribe International never stop. Sit at the gate and watch them land.',
  'Press P for your phone. The Map app works like a real maps app.',
  'Your backpack (I) holds everything you win, catch or buy. There is a laptop inside: press L.',
  'Toss a coin in the fountain and make a wish. It costs one coin.',
  'Every 10 net votes add a tile under a room. Vote for the projects you like.',
  'Club Vibe has a DJ booth and karaoke. Nobody is judging. Well, the judges are.',
  'Feeling tired? Nap on a bench, or soak in the hot tub at Vibe Gym & Spa.',
  'Judging the buildathon? Press J for the judge console.',
  'Pick up litter around the plaza for coins. The tribe thanks you.',
];

export function createDialogue(api) {
  const css = document.createElement('style');
  css.textContent = `
  #dialogue { position:fixed; left:50%; bottom:92px; transform:translateX(-50%); width:min(660px, calc(100vw - 24px)); z-index:9; display:none; border-radius:22px; padding:14px 16px 12px;
    background:rgba(13,19,27,.8); -webkit-backdrop-filter:blur(24px) saturate(1.5); backdrop-filter:blur(24px) saturate(1.5); color:#fff; box-shadow:0 18px 50px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.3); }
  #dialogue.on { display:block; }
  #dialogue .hd { display:flex; align-items:center; gap:12px; }
  #dialogue .pt { width:46px; height:46px; border-radius:50%; display:grid; place-items:center; font:700 22px 'Patrick Hand', system-ui; color:#10151D; flex:none; box-shadow:inset 0 -3px 0 rgba(0,0,0,.18), 0 0 0 2px rgba(255,255,255,.6); }
  #dialogue .nm b { font:22px/1 'Patrick Hand', system-ui; display:block; } #dialogue .nm small { color:rgba(255,255,255,.7); font-size:12.5px; }
  #dialogue .hd .sp { margin-left:auto; display:flex; gap:6px; } #dialogue .hd button { width:32px; height:32px; padding:0; border-radius:50%; }
  #dialogue .tx { font:17px/1.45 system-ui; margin:12px 2px 10px; min-height:50px; white-space:pre-wrap; }
  #dialogue .op { display:grid; gap:6px; }
  #dialogue .op button { text-align:left; border-radius:12px; padding:9px 12px; font-size:14.5px; }
  #dialogue .op button kbd { margin-right:8px; }
  #dialogue form { display:flex; gap:6px; margin-top:8px; } #dialogue form input { flex:1; font:inherit; color:#fff; background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.16); border-radius:12px; padding:9px 12px; }
  @media (max-width:640px) { #dialogue { bottom:150px; } }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'dialogue'; el.setAttribute('role', 'dialog'); document.body.appendChild(el);
  let cur = null, typing = 0, full = '', voice = false, timer = 0;

  // ---------------------------------------------------------------- what people say
  const travelOpt = (label, place) => ({ label, act: () => { close(); api.travel(place); } });
  const bye = { label: 'Bye!', act: () => close() };
  function answer(q, npc) {   // free text, answered by topic (English and Spanish keywords)
    const t = q.toLowerCase();
    const T = (re, text, opts = []) => re.test(t) && { text, options: [...opts, { label: 'Ask something else', next: () => start(npc) }, bye] };
    return T(/mcp|agent|claude|codex|gemini|build|construir|sala|room/, 'Rooms here are built by agents. Add the Vibe Tribe MCP server to your agent, link your account, and ask it to build your room. Or send it with an API key, or draw it from the PDF brief and upload a transparent PNG. An admin approves it and your island rises.', [{ label: 'Build my room', act: () => { close(); api.builder(); } }])
      || T(/vot|tower|torre|tile/, 'Open a profile and upvote or downvote. Every 10 net votes add a tile under the room, so the tower grows. Downvotes take it back down.')
      || T(/fish|pesc|pez|cañ/, 'Stand on the beach where it says "Fish here" and press E. Wait for the float to dip and the "!" to show, then press E fast. Sell what you catch from your backpack.')
      || T(/plane|airport|avi[oó]n|aeropuerto|vuel/, 'Tribe International is out east, on its own island. You can not board the planes, but you can check in, browse the shop and watch them from the gates.', [travelOpt('Take me to the airport', 'airport')])
      || T(/gym|workout|entren|ejercicio|shower|duch|spa/, 'Vibe Gym & Spa has weights, punching bags, treadmills and a spa with showers and a hot tub. Your energy and hygiene will thank you.', [travelOpt('Take me to the gym', 'gym')])
      || T(/club|danc|bail|dj|karaoke|cant|sing|fiesta|party/, 'Club Vibe: a DJ booth, a karaoke stage and a dance floor that lights up on the beat. The bar does mocktails.', [travelOpt('Take me to Club Vibe', 'club')])
      || T(/arcade|game|juego|ticket|prize|premio/, 'The Vibe Arcade has real games, a claw machine and a prize wheel. Trade tickets for prizes at the counter.', [travelOpt('Take me to the arcade', 'arcade')])
      || T(/coin|moneda|donat|don[aá]|support|apoy/, 'You earn coins from vibes, islands you find, quests, litter and fish. Spend them on wishes, or support a project from its profile.')
      || T(/phone|m[oó]vil|backpack|mochila|laptop|port[aá]til|inventor/, 'P opens your phone, I opens your backpack, and L opens the laptop inside it.')
      || T(/judge|juez|win|ganar|hackathon|buildathon|brief|pdf/, 'For the buildathon, the four checks are MCP, an API key, the PDF download and a transparent PNG upload. Press J to see them checked live.', [{ label: 'Open the judge console', act: () => { close(); api.judge(); } }])
      || T(/hello|hi\b|hey|hola|buenas/, pick(['Hey! Nice to meet you.', 'Hola! Welcome to the tribe.', 'Hi there!']))
      || { text: pick(['Hmm, I am not sure about that. Ask me about fishing, the airport, voting or building your room.', 'Good question. I only know my corner of the world: try the phone (P) or the judge console (J).']), options: [{ label: 'Ask something else', next: () => start(npc) }, bye] };
  }

  function start(npc) {
    const n = npc.userData.npc, r = n.room;
    switch (n.kind) {
      case 'owner': {
        const opts = [
          { label: `What is ${r.name}?`, next: () => ({ text: r.about || r.tagline || `${r.name} is my project.`, options: [{ label: 'Can I try it?', next: tryIt }, back(npc)] }) },
          { label: 'Can I try it?', next: tryIt },
          { label: 'Play your introduction', act: () => { api.intro(r); say(`${n.name} plays the introduction.`); } },
          { label: api.following(r) ? 'Stop following you' : `Follow ${r.name}`, act: () => { const on = api.follow(r); say(on ? `Thanks for following! You will see our news in your phone.` : 'No worries.'); } },
          { label: 'Open your profile', act: () => { close(); api.profile(r); } },
        ];
        if (n.founder) opts.unshift({ label: 'What makes a winning entry?', next: () => ({ text: 'Make sure all four checks pass: MCP, an API key, the PDF download and the transparent PNG upload, each making a private draft an admin approves. Then show us the part that makes this world yours.', options: [{ label: 'Open the judge console', act: () => { close(); api.judge(); } }, back(npc)] }) });
        return { text: n.founder ? `Hey, I'm ${n.name}! Thanks for building in the Vibe Tribe buildathon. ${r.tagline || ''}` : `Hi! I'm ${n.name}. Welcome to ${r.name}. ${r.tagline || ''}`, options: [...opts, bye] };
        function tryIt() { return { text: `There is a small playable demo in my profile${r.cta?.[1] ? `, and the real thing is at ${r.cta[1].replace(/^https?:\/\//, '')}` : ''}.`, options: [{ label: 'Show me the demo', act: () => { close(); api.profile(r, 'demo'); } }, back(npc)] }; }
      }
      case 'team': return { text: `${pick(['Hey!', 'Oh, hi!', 'Welcome!'])} I'm ${n.name}, on the ${r.name} team. ${r.owner ? `${r.owner} is around here somewhere.` : ''}`, options: [
        { label: 'What do you work on?', next: () => ({ text: `${r.tagline || 'We build things here'}. Today I am ${pick(['fixing a bug that only happens on Fridays', 'writing the changelog', 'answering support emails', 'reviewing what the agent built overnight', 'making the screens look nice'])}.`, options: [back(npc), bye] }) },
        { label: 'Can I see the project?', act: () => { close(); api.profile(r); } }, bye] };
      case 'trainer': return { text: `I'm ${n.name}, your coach. Lift, box, run, then shower and soak. Your energy drops as you train, your fitness goes up.`, options: [
        { label: 'Start a workout', act: () => { close(); api.start('jacks'); } }, { label: 'Hit the punching bag', act: () => { close(); api.start('box'); } }, { label: 'Any tips?', next: () => ({ text: 'Finish with a shower: training drains your hygiene. And drink water from the cooler by the door.', options: [back(npc), bye] }) }, bye] };
      case 'bartender': return { text: `Welcome to Club Vibe! I'm ${n.name}. What can I get you?`, options: [
        { label: 'A mocktail, please', act: () => { close(); api.start('drink'); } }, { label: 'Some fries', act: () => { close(); api.start('eat'); } },
        { label: 'Who is on the decks tonight?', next: () => ({ text: 'You, if you want! The DJ booth is at the back, the karaoke stage on the left.', options: [{ label: 'I will DJ', act: () => { close(); api.start('dj'); } }, { label: 'I will sing', act: () => { close(); api.start('sing'); } }, bye] }) }, bye] };
      case 'dancer': return { text: pick([`Come dance! I'm ${n.name}.`, `${n.name} here. This track is the best one tonight!`, 'Do not just stand there, the floor is lighting up!']), options: [{ label: 'Dance with you', act: () => { close(); api.start('dance'); } }, bye] };
      case 'agent': return { text: `Welcome to Tribe International. I'm ${n.name} at the check-in desk. The planes are crew only, but I can print you a boarding pass as a souvenir.`, options: [
        { label: 'Check me in', act: () => { close(); api.start('checkin'); } }, { label: 'When is the next flight?', next: () => ({ text: 'There is always one landing or taking off. Look at the departures board, or sit at the gate and watch.', options: [{ label: 'Watch the planes', act: () => { close(); api.start('watch'); } }, bye] }) }, bye] };
      case 'vendor': return { text: `Hi! I'm ${n.name}. What can I get you?`, options: [...(n.menu || []).map(([label, kind]) => ({ label, act: () => { close(); api.start(kind); } })), bye] };
      case 'operator': return { text: `Hey, I'm ${n.name}, I run the rides. Hop on anything you like, it's free. Where to?`, options: [...(n.rides || []).map(([label, id]) => ({ label, act: () => { close(); api.ride(id); } })),
        { label: 'Which one is the scariest?', next: () => ({ text: 'The drop tower. Thirty metres up, a pause, then down in under a second. The coaster is faster, but you see it coming.', options: [{ label: 'Drop tower, then', act: () => { close(); api.ride('drop'); } }, back(npc), bye] }) }, bye] };
      case 'keeper': return { text: `Ahoy, I'm ${n.name}. I keep the light turning so the boats find their way at night. Want to climb up to the gallery? Best view on the river.`, options: [
        { label: 'Take me up', act: () => { close(); api.ride('lighthouse'); } },
        { label: 'What else is out here?', next: () => ({ text: 'The sea arch at the point, tide pools full of crabs, a picnic lawn, and the best fishing rocks in the river. Palm Cove is due south if you want a beach.', options: [{ label: 'Go to Palm Cove', act: () => { close(); api.travel('cove'); } }, back(npc), bye] }) }, bye] };
      case 'lifeguard': return { text: `${n.name}, lifeguard. Water's lovely today. Hammocks are free, coconuts are at the Coco Shack, and there is always a volleyball game going.`, options: [
        { label: 'Play volleyball', act: () => { close(); api.start('volley'); } }, { label: 'Somewhere to relax', act: () => { close(); api.start('nap'); } }, { label: 'Sit by the campfire', act: () => { close(); api.start('campfire'); } }, bye] };
      case 'barista': return { text: `Hi, I'm ${n.name}. Fresh sandwiches, best view of the apron.`, options: [{ label: 'One sandwich, please', act: () => { close(); api.start('eat'); } }, bye] };
      case 'attendant': return { text: `Welcome to the Vibe Arcade! I'm ${n.name}. You have ${api.tickets()} tickets.`, options: [
        { label: 'Trade tickets for a prize', act: () => { close(); api.prizes(); } }, { label: 'How do I get tickets?', next: () => ({ text: 'Play the cabinets, the claw, the hoops and the wheel. High scores pay more.', options: [back(npc), bye] }) }, bye] };
      case 'gamer': return { text: pick([`${n.name} here. I am one level from the high score, do not distract me!`, 'Have you tried Vibe Dash? Jump on the beat.']), options: [{ label: 'Good luck!', act: () => close() }] };
      case 'engineer': return { text: `I'm ${n.name}, on the servers. Every room in this world was built by an agent through MCP, an API key, or a PDF brief and a PNG. We keep all of it running.`, options: [
        { label: 'How do I connect my agent?', next: () => ({ text: `Add ${api.mcpUrl()} to Claude Code, Codex or Gemini CLI, link your account in the browser, then ask it to build your room.`, options: [{ label: 'Build my room', act: () => { close(); api.builder(); } }, back(npc), bye] }) },
        { label: 'Show me the live checks', act: () => { close(); api.judge(); } }, bye] };
      default: return { text: pick([`Hi! I'm ${n.name}.`, `Oh, hello! I'm ${n.name}, just exploring.`, `Hey. ${n.name}. Lovely day on the islands.`]) + ' ' + pick(TIPS), options: [
        { label: 'Any other tips?', next: () => ({ text: pick(TIPS), options: [{ label: 'Another one', next: () => ({ text: pick(TIPS), options: [back(npc), bye] }) }, bye] }) },
        { label: 'Where should I go?', next: () => { const [label, place, why] = pick([['the airport', 'airport', 'The planes are amazing up close.'], ['Club Vibe', 'club', 'The dance floor lights up on the beat.'], ['the gym', 'gym', 'The hot tub alone is worth the trip.'], ['the arcade', 'arcade', 'Win a plush at the claw machine.']]); return { text: `Go to ${label}. ${why}`, options: [travelOpt(`Take me to ${label}`, place), bye] }; } }, bye] };
    }
  }
  const back = npc => ({ label: 'Something else…', next: () => start(npc) });

  // ---------------------------------------------------------------- the box
  function render(node) {
    const n = cur.userData.npc;
    full = node.text; typing = 0;
    el.innerHTML = `<div class="hd"><div class="pt" style="background:${esc(n.color || '#F2C06B')}">${esc((n.name || '?')[0])}</div><div class="nm"><b>${esc(n.name)}</b><small>${esc(n.role || '')}</small></div>
      <div class="sp"><button id="dlVoice" title="Read lines aloud" aria-pressed="${voice}">${voice ? '🔊' : '🔈'}</button><button id="dlClose" aria-label="Close">×</button></div></div>
      <div class="tx" id="dlText"></div><div class="op">${node.options.map((o, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${esc(o.label)}</button>`).join('')}</div>
      <form id="dlAsk"><input id="dlQ" maxlength="120" placeholder="Ask ${esc(n.name)} something…" autocomplete="off"><button>Ask</button></form>`;
    el.querySelector('#dlClose').onclick = close;
    el.querySelector('#dlVoice').onclick = () => { voice = !voice; render(node); if (voice) speak(full); };
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => choose(node.options[+b.dataset.i]));
    el.querySelector('#dlAsk').onsubmit = e => { e.preventDefault(); const q = el.querySelector('#dlQ').value.trim(); if (q) render(answer(q, cur)); };
    clearInterval(timer);
    timer = setInterval(() => { typing = Math.min(full.length, typing + 2); const t = el.querySelector('#dlText'); if (t) t.textContent = full.slice(0, typing); if (typing >= full.length) clearInterval(timer); }, 16);
    if (voice) speak(full);
    api.sfx?.click?.();
  }
  function choose(o) { if (!o) return; if (o.next) render(o.next()); else o.act?.(); }
  function say(text) { render({ text, options: [back(cur), bye] }); }
  function speak(text) { try { speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { rate: 1.05 })); } catch {} }

  function open(npc) {
    if (cur) close();
    cur = npc;
    const o = npc, ud = o.userData;
    ud.talking = true; ud.restoreYaw = o.rotation.y;
    const me = api.playerPos(), wp = o.getWorldPosition(me.clone());
    // face the player: world yaw toward them, minus the parent's yaw
    let py = 0; for (let p = o.parent; p; p = p.parent) py += p.rotation?.y || 0;
    o.rotation.y = Math.atan2(me.x - wp.x, me.z - wp.z) - py; o.updateMatrix?.();
    el.classList.add('on');
    render(start(npc));
    api.onToggle?.(true);
  }
  function close() {
    if (!cur) return;
    cur.userData.talking = false; cur.rotation.y = cur.userData.restoreYaw ?? cur.rotation.y; cur.updateMatrix?.();
    cur = null; clearInterval(timer); el.classList.remove('on');
    try { speechSynthesis.cancel(); } catch {}
    api.onToggle?.(false);
  }
  // keys while talking: numbers pick, Esc closes, E/space finish the line or close
  addEventListener('keydown', e => {
    if (!cur) return;
    if (e.target.closest?.('#dialogue input')) { if (e.key === 'Escape') close(); return; }
    const k = e.key;
    if (/^[1-9]$/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); el.querySelector(`[data-i="${+k - 1}"]`)?.click(); }
    else if (k === 'Escape') { e.stopImmediatePropagation(); close(); }
    else if (k === 'e' || k === 'E' || k === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (typing < full.length) typing = full.length; else close(); }
    else e.stopImmediatePropagation();
  }, true);

  return { open, close, isOpen: () => !!cur, current: () => cur };
}
