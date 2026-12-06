// Title screen + opening cinematic. While the title is up the camera orbits the archipelago
// behind it; on start the camera flies a spline past AI HQ and the arcade, skims the islands,
// threads the gold arch and lands behind the player, with letterbox bars and captions.
import * as THREE from 'three';

const CAPTIONS = [
  [0.02, 'VIBE TRIBE'],
  [0.16, 'Every island is a project.'],
  [0.36, 'Built by agents. Approved by the tribe.'],
  [0.56, 'Vote them up. Watch them rise.'],
  [0.76, 'Games, quests and live launches.'],
  [0.9, 'Your island is waiting.'],
];

export function createIntro({ camera, PC, keyframes, duration = 12.5, sfx, onDone, title = { r: 120, h: 70, lookY: 0 } }) {
  const css = document.createElement('style');
  css.textContent = `
  .cine-bar { position:fixed; left:0; right:0; height:0; background:#000; z-index:13; transition:height .8s cubic-bezier(.6,0,.2,1); pointer-events:none; }
  .cine-bar.top { top:0; } .cine-bar.bot { bottom:0; }
  body.cine .cine-bar { height:11vh; }
  #cineCap { position:fixed; left:0; right:0; bottom:13vh; text-align:center; z-index:14; pointer-events:none; font-family:'Patrick Hand', system-ui; color:#fff;
    font-size:clamp(26px, 4.2vw, 54px); text-shadow:0 3px 0 #10151D, 0 0 30px rgba(0,0,0,.6); opacity:0; transform:translateY(14px); transition:opacity .6s, transform .6s; }
  #cineCap.on { opacity:1; transform:none; }
  #cineCap.big { font-size:clamp(48px, 9vw, 120px); letter-spacing:6px; color:#F2C06B; }
  #cineSkip { position:fixed; right:18px; top:calc(11vh + 12px); z-index:14; font:14px ui-monospace, monospace; color:#f4f1e9; background:rgba(0,0,0,.45); border:1px solid rgba(255,255,255,.3); border-radius:6px; padding:5px 10px; display:none; cursor:pointer; }
  body.cine #cineSkip { display:block; }
  body.intro .hud, body.intro .wdock, body.intro #game, body.intro #minimap, body.intro #help, body.intro #ticker, body.intro #touch, body.intro #prompt, body.intro #toast { opacity:0; pointer-events:none; }
  .hud, .wdock, #game, #minimap, #help, #ticker { transition:opacity .8s; }`;
  document.head.appendChild(css);
  for (const c of ['top', 'bot']) { const d = document.createElement('div'); d.className = 'cine-bar ' + c; document.body.appendChild(d); }
  const cap = document.createElement('div'); cap.id = 'cineCap'; document.body.appendChild(cap);
  const skipBtn = document.createElement('button'); skipBtn.id = 'cineSkip'; skipBtn.textContent = 'Skip ›'; document.body.appendChild(skipBtn);
  document.body.classList.add('intro');

  const posCurve = new THREE.CatmullRomCurve3(keyframes.map(k => k.pos), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(keyframes.map(k => k.look), false, 'centripetal');
  let state = 'title', t = 0, orbit = 0.9, capIdx = -1;
  const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const look = new THREE.Vector3();

  function setCaption(i) {
    if (i === capIdx) return; capIdx = i;
    cap.classList.remove('on');
    setTimeout(() => { cap.textContent = CAPTIONS[i][1]; cap.classList.toggle('big', i === 0); cap.classList.add('on'); }, 260);
  }
  function start() {
    if (state !== 'title') return;
    state = 'fly'; t = 0; document.body.classList.add('cine');
    // the flight starts exactly where the title orbit is
    posCurve.points[0].copy(camera.position); lookCurve.points[0].set(PC.x, title.lookY, PC.z); posCurve.updateArcLengths(); lookCurve.updateArcLengths();
    sfx?.boom?.(); setTimeout(() => sfx?.whoosh?.(), 400); setTimeout(() => sfx?.whoosh?.(), duration * 0.55 * 1000);
  }
  function finish() {
    if (state === 'play') return;
    state = 'play'; cap.classList.remove('on'); document.body.classList.remove('cine');
    setTimeout(() => document.body.classList.remove('intro'), 300);
    sfx?.chord?.(); onDone?.();
  }
  skipBtn.onclick = finish;
  addEventListener('keydown', e => { if (state === 'fly' && t > 0.8) { e.stopImmediatePropagation(); finish(); } }, true);
  addEventListener('pointerdown', e => { if (state === 'fly' && t > 0.8 && e.target !== skipBtn) finish(); }, true);

  // returns true while the intro owns the camera
  function update(dt) {
    if (state === 'title') {
      orbit += dt * 0.05;
      camera.position.set(PC.x + Math.cos(orbit) * title.r, title.h + Math.sin(orbit * 0.7) * title.h * 0.1, PC.z + Math.sin(orbit) * title.r);
      camera.lookAt(PC.x, title.lookY, PC.z);
      return true;
    }
    if (state === 'fly') {
      t += dt;
      const u = Math.min(1, t / duration), e = ease(u);
      camera.position.copy(posCurve.getPointAt(e));
      camera.lookAt(look.copy(lookCurve.getPointAt(e)));
      let i = 0; for (let k = 0; k < CAPTIONS.length; k++) if (u >= CAPTIONS[k][0]) i = k;
      setCaption(i);
      if (u >= 1) finish();
      return true;
    }
    return false;
  }
  return { update, start, finish, get state() { return state; } };
}
