// Four small arcade games played on a cabinet screen over the world: Vibe Dash (runner),
// Snake, Breakout and Pong. Keyboard or touch. Esc closes. Best scores are saved.
const W = 480, H = 320;
const NEON = { bg: '#0d0b1e', grid: '#1d1840', pink: '#ff4fa3', cyan: '#4ff0ff', gold: '#F2C06B', green: '#7cf08a', white: '#f4f1e9' };

export const GAMES = {
  dash: { title: 'VIBE DASH', help: 'Space / ↑ / tap to jump' },
  snake: { title: 'SNAKE', help: 'Arrows / swipe to turn' },
  breakout: { title: 'BREAKOUT', help: '← → / drag to move' },
  pong: { title: 'PONG', help: '↑ ↓ / drag to move · first to 5' },
};

function makeDash() {
  const g = { y: 0, vy: 0, t: 0, speed: 220, obs: [], coins: [], score: 0, over: false, spawn: 0.8 };
  return {
    step(dt, inp) {
      if (g.over) return;
      g.t += dt; g.speed = 220 + g.t * 9;
      if (inp.action && g.y <= 0) { g.vy = 430; inp.action = false; }
      g.vy -= 1300 * dt; g.y = Math.max(0, g.y + g.vy * dt); if (g.y === 0) g.vy = Math.max(0, g.vy);
      g.spawn -= dt;
      if (g.spawn <= 0) {
        const tall = Math.random() < 0.35;
        g.obs.push({ x: W + 10, w: 18 + Math.random() * 14, h: tall ? 44 : 26 });
        if (Math.random() < 0.6) g.coins.push({ x: W + 90, y: 60 + Math.random() * 60 });
        g.spawn = 0.7 + Math.random() * 0.8 - Math.min(0.35, g.t * 0.01);
      }
      for (const o of g.obs) o.x -= g.speed * dt;
      for (const c of g.coins) c.x -= g.speed * dt;
      g.obs = g.obs.filter(o => o.x > -40); g.coins = g.coins.filter(c => c.x > -20 && !c.got);
      const px = 70, py = H - 60 - g.y;
      for (const o of g.obs) if (px + 18 > o.x && px < o.x + o.w && py + 22 > H - 60 - o.h + 22) g.over = true;
      for (const c of g.coins) if (Math.abs(c.x - (px + 9)) < 16 && Math.abs((H - 60 - c.y) - (py + 11)) < 22) { c.got = true; g.score += 5; }
      g.score += dt * 10;
    },
    draw(x) {
      x.fillStyle = NEON.pink; x.fillRect(0, H - 38, W, 3);
      for (let i = 0; i < 12; i++) { x.fillStyle = NEON.grid; x.fillRect(((i * 60 - g.t * g.speed * 0.5) % W + W) % W, H - 34, 2, 34); }
      const px = 70, py = H - 60 - g.y;
      x.fillStyle = NEON.cyan; x.shadowColor = NEON.cyan; x.shadowBlur = 12; x.fillRect(px, py, 18, 22); x.shadowBlur = 0;
      x.fillStyle = NEON.pink; for (const o of g.obs) x.fillRect(o.x, H - 38 - o.h, o.w, o.h);
      x.fillStyle = NEON.gold; for (const c of g.coins) { x.beginPath(); x.arc(c.x, H - 60 - c.y + 11, 6, 0, 7); x.fill(); }
    },
    get score() { return Math.floor(g.score); }, get over() { return g.over; },
  };
}

function makeSnake() {
  const C = 16, cols = W / C, rows = (H - 30) / C;
  const g = { body: [[8, 8], [7, 8], [6, 8]], dir: [1, 0], next: [1, 0], food: [15, 8], acc: 0, over: false, score: 0 };
  const placeFood = () => { do { g.food = [Math.floor(Math.random() * cols), Math.floor(Math.random() * rows)]; } while (g.body.some(b => b[0] === g.food[0] && b[1] === g.food[1])); };
  return {
    step(dt, inp) {
      if (g.over) return;
      if (inp.dir && !(inp.dir[0] === -g.dir[0] && inp.dir[1] === -g.dir[1])) g.next = inp.dir;
      g.acc += dt; const rate = Math.max(0.06, 0.13 - g.score * 0.002);
      while (g.acc > rate) {
        g.acc -= rate; g.dir = g.next;
        const h = [g.body[0][0] + g.dir[0], g.body[0][1] + g.dir[1]];
        if (h[0] < 0 || h[1] < 0 || h[0] >= cols || h[1] >= rows || g.body.some(b => b[0] === h[0] && b[1] === h[1])) { g.over = true; return; }
        g.body.unshift(h);
        if (h[0] === g.food[0] && h[1] === g.food[1]) { g.score++; placeFood(); } else g.body.pop();
      }
    },
    draw(x) {
      x.fillStyle = NEON.gold; x.shadowColor = NEON.gold; x.shadowBlur = 10; x.fillRect(g.food[0] * C + 3, g.food[1] * C + 33, C - 6, C - 6);
      x.shadowColor = NEON.green; x.fillStyle = NEON.green;
      g.body.forEach(([a, b], i) => { x.globalAlpha = 1 - i / (g.body.length + 6); x.fillRect(a * C + 1, b * C + 31, C - 2, C - 2); });
      x.globalAlpha = 1; x.shadowBlur = 0;
    },
    get score() { return g.score; }, get over() { return g.over; },
  };
}

function makeBreakout() {
  const g = { px: W / 2, bx: W / 2, by: H - 60, vx: 150, vy: -220, bricks: [], lives: 3, score: 0, over: false, served: false };
  const colors = [NEON.pink, NEON.gold, NEON.cyan, NEON.green];
  const layout = () => { g.bricks = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) g.bricks.push({ x: 20 + c * 44, y: 50 + r * 18, c: colors[r] }); };
  layout();
  return {
    step(dt, inp) {
      if (g.over) return;
      if (inp.x != null) g.px = inp.x; if (inp.left) g.px -= 360 * dt; if (inp.right) g.px += 360 * dt;
      g.px = Math.max(36, Math.min(W - 36, g.px));
      if (!g.served) { g.bx = g.px; g.by = H - 44; if (inp.action || inp.x != null || inp.left || inp.right) g.served = true; return; }
      g.bx += g.vx * dt; g.by += g.vy * dt;
      if (g.bx < 6 || g.bx > W - 6) g.vx *= -1;
      if (g.by < 36) g.vy = Math.abs(g.vy);
      if (g.by > H - 40 && g.by < H - 30 && Math.abs(g.bx - g.px) < 40 && g.vy > 0) { g.vy = -Math.abs(g.vy) * 1.03; g.vx = (g.bx - g.px) * 6; }
      if (g.by > H) { g.lives--; g.served = false; g.vy = -220; g.vx = 150; if (!g.lives) g.over = true; }
      for (const b of g.bricks) if (!b.hit && g.bx > b.x && g.bx < b.x + 40 && g.by > b.y && g.by < b.y + 14) { b.hit = true; g.vy *= -1; g.score++; break; }
      if (g.bricks.every(b => b.hit)) { layout(); g.vy *= 1.1; }
    },
    draw(x) {
      for (const b of g.bricks) if (!b.hit) { x.fillStyle = b.c; x.fillRect(b.x, b.y, 40, 14); }
      x.fillStyle = NEON.cyan; x.shadowColor = NEON.cyan; x.shadowBlur = 12; x.fillRect(g.px - 36, H - 34, 72, 8);
      x.fillStyle = NEON.white; x.beginPath(); x.arc(g.bx, g.by, 6, 0, 7); x.fill(); x.shadowBlur = 0;
      x.fillStyle = NEON.pink; x.font = '16px monospace'; x.fillText('♥'.repeat(g.lives), W - 70, 22);
    },
    get score() { return g.score; }, get over() { return g.over; },
  };
}

function makePong() {
  const g = { py: H / 2, cy: H / 2, bx: W / 2, by: H / 2, vx: 240, vy: 120, me: 0, cpu: 0, over: false };
  const reset = dir => { g.bx = W / 2; g.by = H / 2; g.vx = 240 * dir; g.vy = (Math.random() - 0.5) * 260; };
  return {
    step(dt, inp) {
      if (g.over) return;
      if (inp.y != null) g.py = inp.y; if (inp.up) g.py -= 330 * dt; if (inp.down) g.py += 330 * dt;
      g.py = Math.max(60, Math.min(H - 30, g.py));
      g.cy += Math.sign(g.by - g.cy) * Math.min(Math.abs(g.by - g.cy), 210 * dt);
      g.bx += g.vx * dt; g.by += g.vy * dt;
      if (g.by < 40 || g.by > H - 6) g.vy *= -1;
      if (g.bx < 30 && Math.abs(g.by - g.py) < 32 && g.vx < 0) { g.vx = Math.abs(g.vx) * 1.06; g.vy += (g.by - g.py) * 5; }
      if (g.bx > W - 30 && Math.abs(g.by - g.cy) < 32 && g.vx > 0) { g.vx = -Math.abs(g.vx) * 1.04; g.vy += (g.by - g.cy) * 4; }
      if (g.bx < 0) { g.cpu++; reset(1); } if (g.bx > W) { g.me++; reset(-1); }
      if (g.me >= 5 || g.cpu >= 5) g.over = true;
    },
    draw(x) {
      x.fillStyle = NEON.grid; for (let y = 40; y < H; y += 20) x.fillRect(W / 2 - 1, y, 2, 10);
      x.shadowBlur = 12; x.shadowColor = NEON.cyan; x.fillStyle = NEON.cyan; x.fillRect(16, g.py - 30, 8, 60);
      x.shadowColor = NEON.pink; x.fillStyle = NEON.pink; x.fillRect(W - 24, g.cy - 30, 8, 60);
      x.fillStyle = NEON.white; x.beginPath(); x.arc(g.bx, g.by, 6, 0, 7); x.fill(); x.shadowBlur = 0;
      x.font = '28px monospace'; x.fillStyle = NEON.cyan; x.fillText(String(g.me), W / 2 - 50, 70); x.fillStyle = NEON.pink; x.fillText(String(g.cpu), W / 2 + 34, 70);
    },
    get score() { return g.me * 10 + (g.over && g.me >= 5 ? 25 : 0); }, get over() { return g.over; },
  };
}
const MAKERS = { dash: makeDash, snake: makeSnake, breakout: makeBreakout, pong: makePong };

export function createArcadeOverlay({ store, onScore, sfx }) {
  const css = document.createElement('style');
  css.textContent = `#mini { position:fixed; inset:0; display:none; align-items:center; justify-content:center; background:rgba(5,4,16,.72); z-index:12; touch-action:none; }
  #mini .cab { background:#16122e; border:3px solid #ff4fa3; border-radius:16px; padding:12px; box-shadow:0 0 30px rgba(255,79,163,.45), inset 0 0 20px rgba(79,240,255,.15); max-width:96vw; }
  #mini canvas { display:block; width:min(88vw, 720px); aspect-ratio:3/2; image-rendering:pixelated; border-radius:8px; background:#0d0b1e; }
  #mini .bar { display:flex; justify-content:space-between; color:#4ff0ff; font:16px ui-monospace, monospace; margin-top:8px; gap:12px; flex-wrap:wrap; }
  #mini button { font:15px ui-monospace, monospace; background:#ff4fa3; color:#10151D; border:0; border-radius:6px; padding:6px 12px; cursor:pointer; }`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'mini';
  root.innerHTML = `<div class="cab"><canvas width="${W}" height="${H}"></canvas><div class="bar"><span id="miniHelp"></span><span id="miniBest"></span><button id="miniExit">Exit (Esc)</button></div></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('canvas'), x = cv.getContext('2d');
  let kind = null, game = null, raf = 0, last = 0, ended = false;
  const inp = { action: false, dir: null, left: false, right: false, up: false, down: false, x: null, y: null };
  const best = () => store.get('vt-arcade', {})[kind] || 0;
  function start() { game = MAKERS[kind](); ended = false; Object.assign(inp, { action: false, dir: null, x: null, y: null }); }
  function open(k) {
    kind = k; root.style.display = 'flex'; start();
    root.querySelector('#miniHelp').textContent = GAMES[k].help; root.querySelector('#miniBest').textContent = 'BEST ' + best();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { root.style.display = 'none'; cancelAnimationFrame(raf); kind = null; }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    game.step(dt, inp); inp.dir = null;
    x.fillStyle = NEON.bg; x.fillRect(0, 0, W, H);
    game.draw(x);
    x.fillStyle = NEON.gold; x.font = '18px monospace'; x.fillText(GAMES[kind].title, 12, 22); x.fillText('SCORE ' + game.score, W / 2 - 50, 22);
    if (game.over) {
      if (!ended) {
        ended = true; const s = game.score, all = store.get('vt-arcade', {}), rec = s > (all[kind] || 0);
        if (rec) { all[kind] = s; store.set('vt-arcade', all); root.querySelector('#miniBest').textContent = 'BEST ' + s; }
        onScore?.(kind, s, rec); sfx?.[rec ? 'level' : 'quest']?.();
      }
      x.fillStyle = 'rgba(13,11,30,.75)'; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.fillStyle = NEON.pink; x.font = '40px monospace'; x.fillText('GAME OVER', W / 2, H / 2 - 20);
      x.fillStyle = NEON.white; x.font = '18px monospace'; x.fillText(`score ${game.score} · best ${best()}`, W / 2, H / 2 + 14); x.fillText('Space / tap to play again', W / 2, H / 2 + 44); x.textAlign = 'left';
      if (inp.action) start();
    }
    inp.action = false;
    raf = requestAnimationFrame(loop);
  }
  const keyMap = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  addEventListener('keydown', e => {
    if (!kind) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === 'Escape') return close();
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') inp.action = true;
    if (keyMap[e.key]) inp.dir = keyMap[e.key];
    if (e.key === 'ArrowLeft' || e.key === 'a') inp.left = true; if (e.key === 'ArrowRight' || e.key === 'd') inp.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w') inp.up = true; if (e.key === 'ArrowDown' || e.key === 's') inp.down = true;
  }, true);
  addEventListener('keyup', e => {
    if (!kind) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') inp.left = false; if (e.key === 'ArrowRight' || e.key === 'd') inp.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w') inp.up = false; if (e.key === 'ArrowDown' || e.key === 's') inp.down = false;
  }, true);
  let touch0 = null;
  cv.addEventListener('pointerdown', e => { touch0 = [e.clientX, e.clientY]; inp.action = true; });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H;
    if (e.buttons || e.pointerType === 'touch') { if (kind === 'breakout') inp.x = px; if (kind === 'pong') inp.y = py; }
    if (touch0 && kind === 'snake') { const dx = e.clientX - touch0[0], dy = e.clientY - touch0[1]; if (Math.hypot(dx, dy) > 24) { inp.dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; touch0 = [e.clientX, e.clientY]; } }
  });
  cv.addEventListener('pointerup', () => { touch0 = null; });
  root.querySelector('#miniExit').onclick = close;
  return { open, close, isOpen: () => !!kind, scores: () => store.get('vt-arcade', {}) };
}
