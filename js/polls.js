// Visitor polls (live server): a Tribe poll everyone can answer at the Tribe Center board, and one
// poll per room that its owner runs from the profile. One vote per person (members by account,
// guests by browser), changeable; results update live for everyone over the live stream.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createPolls({ sid, toast, game }) {
  const open = new Map();   // room slug -> render function for each poll on screen
  const css = document.createElement('style');
  css.textContent = `
  .poll .q { font-weight:700; margin-bottom:8px; } .poll .opt { position:relative; display:block; width:100%; text-align:left; margin:6px 0; padding:9px 12px; border-radius:12px; overflow:hidden; }
  .poll .opt i { position:absolute; left:0; top:0; bottom:0; background:rgba(114,198,189,.28); z-index:0; transition:width .4s; } .poll .opt span { position:relative; z-index:1; display:flex; justify-content:space-between; gap:8px; }
  .poll .opt.mine { box-shadow:inset 0 0 0 2px #72C6BD; } .poll small { color:rgba(255,255,255,.65); }
  .poll .mk { display:grid; gap:6px; margin-top:10px; } .poll .mk input { font:inherit; color:#fff; background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.16); border-radius:10px; padding:7px 10px; }`;
  document.head.appendChild(css);

  async function render(box, slug, { canCreate = false } = {}) {
    if (!box) return;
    const draw = v => {
      const p = v.poll;
      box.className = 'poll';
      box.innerHTML = p ? `<div class="q">${esc(p.question)}</div>${p.options.map((o, i) => { const pct = p.total ? Math.round(p.counts[i] / p.total * 100) : 0; return `<button class="opt${p.mine === i ? ' mine' : ''}" data-o="${i}"><i style="width:${pct}%"></i><span><b>${esc(o)}</b><small>${pct}% · ${p.counts[i]}</small></span></button>`; }).join('')}<small>${p.total} vote${p.total === 1 ? '' : 's'}. ${p.mine == null ? 'Tap an option to vote.' : 'You can change your vote.'}</small>`
        : `<small>No poll here yet.${canCreate ? ' Ask your visitors something:' : ''}</small>`;
      if (canCreate) box.insertAdjacentHTML('beforeend', `<form class="mk"><input name="q" maxlength="120" placeholder="Your question" required>${[0, 1, 2, 3].map(i => `<input name="o${i}" maxlength="60" placeholder="Option ${i + 1}${i < 2 ? '' : ' (optional)'}" ${i < 2 ? 'required' : ''}>`).join('')}<button>${p ? 'Start a new poll' : 'Start the poll'}</button></form>`);
      box.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
        const r = await fetch(`api/polls/${slug}/vote`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sid, option: +b.dataset.o }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) { toast(j.error || 'Vote not counted.'); return; }
        draw(j); game?.event('poll', slug); game?.sfx?.click?.();
      });
      const f = box.querySelector('form.mk');
      if (f) f.onsubmit = async e => {
        e.preventDefault(); const val = n => f.querySelector(`[name=${n}]`).value.trim();
        const r = await fetch(`api/polls/${slug}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: val('q'), options: [0, 1, 2, 3].map(i => val('o' + i)).filter(Boolean) }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) { toast(j.error || 'Could not start the poll.'); return; }
        toast('Your poll is live. Visitors see the results as they vote.'); draw(j);
      };
      latest = v;
    };
    let latest = null;
    draw(await fetch(`api/polls/${slug}?sid=${sid}`).then(r => r.json()).catch(() => ({ poll: null })));
    open.set(slug, v => { if (!document.body.contains(box)) { open.delete(slug); return; } draw({ poll: { ...v.poll, mine: v.poll.id === latest?.poll?.id ? latest.poll.mine : null } }); });
  }
  // the live stream says a poll changed: redraw it wherever it is on screen
  const onPoll = d => open.get(d.room)?.(d);
  return { render, onPoll };
}
