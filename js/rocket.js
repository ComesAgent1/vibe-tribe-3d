// Vibe Space Center: a launch pad on the far bank with a two-stage rocket and a crew capsule you
// can fly in. Boarding plays a ~55 s cinematic: countdown, ignition, liftoff, the ascent with the
// floating world falling away, stage separation, orbit among the planets, a close-up of you at the
// capsule window (amazed), "3 hours later", re-entry in a plasma glow, parachutes, splashdown in
// the outer sea, and you are back at Tribe Center in an astronaut suit.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const easeInOut = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const texOf = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ------------------------------------------------------------------ the astronaut suit you come back in
export function createSuit({ store }) {
  // only for this session: reloading the world takes the suit off
  let on = false; store.set?.('vt-suit', false);
  const white = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.55 });
  const grey = new THREE.MeshStandardMaterial({ color: '#9aa1ab', roughness: 0.5, metalness: 0.3 });
  const visor = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.12, metalness: 0.95, emissive: '#3a2506', emissiveIntensity: 0.4 });
  const patch = new THREE.MeshStandardMaterial({ color: '#e5484d', roughness: 0.6 });
  function apply(obj) {
    obj.traverse(o => { if (o.userData.suitPart) o.removeFromParent(); });
    if (!on) return;
    const head = obj.getObjectByName('head'), torso = obj.getObjectByName('torso');
    if (head) {   // head bone space: the head spans x ±0.23, y 0..0.43, face towards +z
      const h = new THREE.Group(); h.userData.suitPart = true; h.position.set(0, 0.2, -0.02); head.add(h);
      h.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 28, 20), white));
      const v = new THREE.Mesh(new THREE.SphereGeometry(0.357, 28, 16, Math.PI / 2 - 0.9, 1.8, 0.9, 1.15), visor); h.add(v);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 28), grey); rim.rotation.x = Math.PI / 2; rim.position.y = -0.2; h.add(rim);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.06), grey); lamp.position.set(0.24, 0.12, 0.17); h.add(lamp);
    }
    if (torso) {
      const p = new THREE.Group(); p.userData.suitPart = true; torso.add(p);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.22, 0.12), white); pack.position.set(0, 0.1, -0.2); p.add(pack);
      for (const x of [-0.07, 0.07]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 12), grey); t.position.set(x, 0.1, -0.28); p.add(t); }
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.01), patch); flag.position.set(-0.09, 0.12, 0.137); p.add(flag);
    }
    obj.traverse(o => { if (o.isMesh && o.parent?.userData.suitPart || o.userData.suitPart) o.castShadow = true; });
  }
  return { apply, get on() { return on; }, set(v) { on = !!v; } };
}

// ------------------------------------------------------------------ the launch site and the flight
export function createRocket(ctx) {
  const { scene, center, yaw, L, addBox, tag, spawn, cache, paint, look, AVATARS, camera, game, toast, groundAt, setView, onEnd, landing } = ctx;
  const rand = rng(77);
  const site = new THREE.Group(); site.position.set(center.x, L, center.z); site.rotation.y = yaw; scene.add(site);
  site.updateMatrixWorld(true);
  const toWorld = (x, z, y = 0) => site.localToWorld(V(x, y, z));
  const outward = toWorld(0, -1).sub(toWorld(0, 0)).setY(0).normalize();   // away from Tribe Center
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const solid = (x, z, w, d, top) => { const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => toWorld(x + a, z + b)); addBox({ minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)), bottom: 0, top: L + top }); };

  // ---- the pad: a concrete deck, the flame trench, the hold-down ring
  const concrete = M('#b9b6ae', { roughness: 0.95 }), dark = M('#2a2d33', { roughness: 0.9 }), steel = M('#41464f', { metalness: 0.5, roughness: 0.45 }), red = M('#d64541');
  mesh(new THREE.CylinderGeometry(21, 22, 0.5, 8), concrete, site, 0, 0.25, 0);
  mesh(new THREE.BoxGeometry(7, 0.08, 46), dark, site, 0, 0.52, 0).rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.5, 16), steel, site, 0, 1.25, 0); solid(0, 0, 6.4, 6.4, 1.9);
  for (const [x, z] of [[-14, 10], [14, 10], [-14, -10], [14, -10]]) {   // lightning masts with floodlights
    mesh(new THREE.CylinderGeometry(0.25, 0.35, 34, 8), steel, site, x, 17, z); solid(x, z, 0.8, 0.8, 34);
    const fl = mesh(new THREE.BoxGeometry(1.2, 0.7, 0.4), M('#fff6d8', { emissive: '#fff1c0', emissiveIntensity: 0.8 }), site, x * 0.93, 30, z * 0.93);
    fl.userData.light = { color: '#fff1d0', power: 90, range: 30 };
  }
  // the service tower, on the far side of the rocket: four legs, cross braces, a red top
  const TW = { z: -7.2, s: 4.2, h: 58 };
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.BoxGeometry(0.4, TW.h, 0.4), steel, site, x * TW.s / 2, TW.h / 2, TW.z + z * TW.s / 2);
  solid(0, TW.z, TW.s + 0.6, TW.s + 0.6, TW.h);
  { const n = Math.floor(TW.h / 4), braces = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, Math.hypot(TW.s, 4), 0.14), steel, n * 8); let k = 0;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) for (const [side, flip] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1], [3, 1], [3, -1]]) {
      const y = i * 4 + 2, a = side * Math.PI / 2, ox = Math.sin(a) * TW.s / 2, oz = Math.cos(a) * TW.s / 2;
      e.set(0, a, flip * Math.atan2(TW.s, 4)); q.setFromEuler(e);
      braces.setMatrixAt(k++, m4.compose(V(ox, y, TW.z + oz), q, V(1, 1, 1)));
    }
    braces.count = k; site.add(braces); }
  mesh(new THREE.BoxGeometry(TW.s + 0.8, 1.2, TW.s + 0.8), red, site, 0, TW.h + 0.6, TW.z);
  // crew access arm at the capsule hatch; it swings away before launch
  const armPivot = new THREE.Group(); armPivot.position.set(TW.s / 2 - 0.3, 46.4, TW.z + 0.8); site.add(armPivot);
  mesh(new THREE.BoxGeometry(1.6, 0.25, 5.4), steel, armPivot, -1, 0, 2.7);
  mesh(new THREE.BoxGeometry(1.8, 2.4, 1.6), M('#e9e6df'), armPivot, -1, 1.3, 5.2);   // the white room at the hatch
  for (const x of [-1.8, -0.2]) mesh(new THREE.BoxGeometry(0.06, 1, 5.4), steel, armPivot, x, 0.6, 2.7);
  // a sign, a few lights, a viewing stand
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: texOf(1024, 232, (x, w, h) => { x.fillStyle = '#10151D'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f1e9'; x.font = '800 104px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VIBE SPACE CENTER', w / 2, h / 2 - 18); x.fillStyle = '#e5484d'; x.font = '600 44px system-ui'; x.fillText('CREW FLIGHTS · DAILY', w / 2, h / 2 + 62); }) }));
  sign.position.set(0, 4.6, 30.5); site.add(sign);
  for (const x of [-6.6, 6.6]) { mesh(new THREE.BoxGeometry(0.3, 6.2, 0.3), steel, site, x, 3.1, 30.4); solid(x, 30.4, 0.6, 0.6, 6); }
  const kiosk = mesh(new THREE.BoxGeometry(2.4, 2.2, 1.2), M('#e9e6df'), site, 4, 1.1, 22.6); solid(4, 22.6, 2.4, 1.2, 2.2);
  mesh(new THREE.BoxGeometry(2.0, 0.6, 0.05), M('#e5484d', { emissive: '#e5484d', emissiveIntensity: 0.6 }), site, 4, 1.8, 23.23);
  kiosk.userData.light = { color: '#ffd9c0', power: 14, range: 8, y: 1.6 };
  const gate = toWorld(4, 24.4), arrive = toWorld(0, 34), arriveFace = Math.atan2(-outward.x, -outward.z) + Math.PI;

  // ---------------------------------------------------------------- the rocket (origin at the engine nozzles)
  const white = M('#f3f2ee', { roughness: 0.5 }), black = M('#1d2026', { roughness: 0.6 }), metal = M('#5a5f68', { metalness: 0.7, roughness: 0.35 }), panel = M('#20325a', { metalness: 0.4, roughness: 0.3 });
  const rocket = new THREE.Group(); scene.add(rocket);
  const stage1 = new THREE.Group(); rocket.add(stage1);
  const bell = new THREE.CylinderGeometry(0.28, 0.5, 0.95, 14, 1, true);
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2, r = i === 8 ? 0 : 1.25; mesh(bell, M('#3b3f46', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }), stage1, Math.cos(a) * r, 0.47, Math.sin(a) * r); }
  mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.5, 32), black, stage1, 0, 1.15, 0);
  mesh(new THREE.CylinderGeometry(2.0, 2.0, 29.5, 40), white, stage1, 0, 1.4 + 14.75, 0);
  mesh(new THREE.CylinderGeometry(2.02, 2.02, 2.6, 40), black, stage1, 0, 30.9 + 1.3, 0);   // interstage
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4;
    const leg = mesh(new THREE.BoxGeometry(0.5, 8, 0.35), black, stage1, Math.cos(a) * 2.05, 5.4, Math.sin(a) * 2.05); leg.rotation.y = -a;
    const fin = mesh(new THREE.BoxGeometry(1.4, 0.12, 1.2), metal, stage1, Math.cos(a) * 2.6, 31.2, Math.sin(a) * 2.6); fin.rotation.y = -a; }
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 16), new THREE.MeshBasicMaterial({ transparent: true, map: texOf(128, 1024, (x, w, h) => { x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.fillStyle = '#10151D'; x.font = '900 104px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VIBE TRIBE', 0, 0); }) }));
  decal.position.set(0, 18, 2.012); stage1.add(decal);
  const upper = new THREE.Group(); upper.position.y = 33.5; rocket.add(upper);
  mesh(new THREE.CylinderGeometry(0.42, 0.75, 1.3, 14, 1, true), M('#3b3f46', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }), upper, 0, -0.55, 0);   // vacuum engine
  const stage2 = mesh(new THREE.CylinderGeometry(2.0, 2.0, 9, 40), white, upper, 0, 4.5, 0);
  mesh(new THREE.CylinderGeometry(2.4, 2.0, 2.1, 40), panel, upper, 0, 10.05, 0);   // trunk with solar cells
  // the capsule (origin at the bottom of its heat shield), window towards +z
  const capsule = new THREE.Group(); capsule.position.y = 11.1; upper.add(capsule);
  mesh(new THREE.CylinderGeometry(2.45, 2.42, 0.28, 40), M('#4a3a30', { roughness: 0.9 }), capsule, 0, 0.14, 0);
  const W = { gap: 0.36, y: 1.63, r: 0.62 };
  const hull = mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.6, 48, 1, true, W.gap, Math.PI * 2 - 2 * W.gap), M('#f3f2ee', { roughness: 0.45, side: THREE.DoubleSide }), capsule, 0, 1.58, 0);
  { const cw = 2 * 2.4 * Math.sin(W.gap), shape = new THREE.Shape(); shape.moveTo(-cw / 2, -1.3); shape.lineTo(cw / 2, -1.3); shape.lineTo(cw / 2, 1.3); shape.lineTo(-cw / 2, 1.3); shape.closePath();
    const hole = new THREE.Path(); hole.absarc(0, W.y - 1.58, W.r, 0, Math.PI * 2, true); shape.holes.push(hole);
    mesh(new THREE.ShapeGeometry(shape, 24), M('#f3f2ee', { roughness: 0.45, side: THREE.DoubleSide }), capsule, 0, 1.58, 2.4 * Math.cos(W.gap));
    mesh(new THREE.TorusGeometry(W.r + 0.04, 0.07, 10, 40), metal, capsule, 0, W.y, 2.4 * Math.cos(W.gap) + 0.02);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(W.r, 40), new THREE.MeshStandardMaterial({ color: '#bcd8ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.6, depthWrite: false })); glass.position.set(0, W.y, 2.4 * Math.cos(W.gap) - 0.01); capsule.add(glass); }
  mesh(new THREE.CylinderGeometry(1.0, 2.4, 2.3, 48), white, capsule, 0, 2.88 + 1.15, 0);
  mesh(new THREE.ConeGeometry(1.0, 1.6, 32), white, capsule, 0, 5.03 + 0.8, 0);
  mesh(new THREE.ConeGeometry(0.28, 0.5, 16), black, capsule, 0, 6.6, 0);
  // inside: dark walls, glowing screens, a seat
  const inside = new THREE.Group(); capsule.add(inside);
  mesh(new THREE.CylinderGeometry(2.28, 2.28, 2.5, 32, 1, true), M('#2b313b', { side: THREE.BackSide, roughness: 0.8 }), inside, 0, 1.55, 0);
  mesh(new THREE.CircleGeometry(2.28, 32).rotateX(-Math.PI / 2), M('#1c2027'), inside, 0, 0.3, 0);
  for (const [a, c] of [[2.3, '#4ff0ff'], [3.14, '#72C6BD'], [-2.3, '#F2C06B']]) { const s = mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshBasicMaterial({ color: c }), inside, Math.sin(a) * 2.2, 1.9, Math.cos(a) * 2.2); s.rotation.y = a + Math.PI; }
  mesh(new THREE.BoxGeometry(1.3, 0.25, 1.1), M('#3a3f48'), inside, 0, 0.55, -0.2);
  // you, at the window
  let pilot = null, pilotMixer = null, pilotBones = null, wow = null;
  function seatPilot() {
    if (pilot) pilot.removeFromParent();
    const id = AVATARS[look.body % AVATARS.length]; if (!cache[id]) return;
    pilot = spawn(id); pilot.scale.setScalar(2.5); paint(pilot, look.hue, look.sat); pilot.position.set(0, 0.32, 0.85); capsule.add(pilot);
    pilotMixer = new THREE.AnimationMixer(pilot); const idle = THREE.AnimationClip.findByName(cache[id].animations, 'idle'); if (idle) pilotMixer.clipAction(idle).play();
    pilotBones = { head: pilot.getObjectByName('head'), l: pilot.getObjectByName('arm-left'), r: pilot.getObjectByName('arm-right'), torso: pilot.getObjectByName('torso') };
    wow = tag('!', 'tag bubble'); wow.position.set(0, 1.05, 0); wow.visible = false; pilot.add(wow);
  }

  // flames: an outer plume and a hot core, each a cone pointing down from the nozzles
  const plumeTex = texOf(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(0.45, 'rgba(255,150,60,.55)'); g.addColorStop(0.85, 'rgba(255,230,170,.95)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const makeFlame = (r, len, parent, y) => {
    const g = new THREE.Group(); g.position.y = y; parent.add(g);
    const mat = new THREE.MeshBasicMaterial({ map: plumeTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const outer = new THREE.Mesh(new THREE.ConeGeometry(r, len, 24, 1, true), mat); outer.rotation.x = Math.PI; outer.position.y = -len / 2; g.add(outer);
    const core = new THREE.Mesh(new THREE.ConeGeometry(r * 0.45, len * 0.55, 18, 1, true), mat.clone()); core.material.color.set('#fff3c8'); core.rotation.x = Math.PI; core.position.y = -len * 0.275; g.add(core);
    g.scale.setScalar(0.001); g.visible = false; return g;
  };
  const flame1 = makeFlame(1.9, 16, stage1, 0.05), flame2 = makeFlame(1.1, 9, upper, -1.2);

  // re-entry plasma round the heat shield, flaring up past the capsule
  const plasmaTex = texOf(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.25, 'rgba(255,170,60,.85)'); g.addColorStop(0.7, 'rgba(255,80,30,.3)'); g.addColorStop(1, 'rgba(255,60,20,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const plasma = new THREE.Mesh(new THREE.ConeGeometry(4.8, 10, 28, 1, true), new THREE.MeshBasicMaterial({ map: plasmaTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 }));
  plasma.rotation.x = Math.PI; plasma.position.y = 4; plasma.visible = false; capsule.add(plasma);

  // parachutes: three striped canopies on risers
  const chuteTex = texOf(256, 64, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4f1e9' : '#e8722c'; x.fillRect(i * w / 16, 0, w / 16, h); } });
  const chutes = new THREE.Group(); chutes.position.y = 6.8; chutes.visible = false; capsule.add(chutes);
  const canopies = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 6.5, 26, Math.sin(a) * 6.5); g.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); chutes.add(g);
    const c = new THREE.Mesh(new THREE.SphereGeometry(8.5, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ map: chuteTex, side: THREE.DoubleSide, roughness: 0.8 })); c.scale.y = 0.55; g.add(c);
    canopies.push(g);
  }
  const riserGeo = new THREE.BufferGeometry(); riserGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 8 * 2 * 3), 3));
  const risers = new THREE.LineSegments(riserGeo, new THREE.LineBasicMaterial({ color: '#d8d2c4' })); risers.frustumCulled = false; chutes.add(risers);
  function updateRisers() {
    chutes.updateWorldMatrix(true, true);
    const p = riserGeo.attributes.position; let k = 0;
    canopies.forEach(g => { for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2, rim = g.localToWorld(V(Math.cos(a) * 8.3 * g.scale.x, 0.2, Math.sin(a) * 8.3 * g.scale.x)); chutes.worldToLocal(rim); p.setXYZ(k++, 0, 0, 0); p.setXYZ(k++, rim.x, rim.y, rim.z); } });
    p.needsUpdate = true;
  }

  // ---------------------------------------------------------------- particles: smoke, sparks, spray
  function particles(count, mat, geo) {
    const im = new THREE.InstancedMesh(geo, mat, count); im.frustumCulled = false; im.count = count; scene.add(im);
    const P = Array.from({ length: count }, () => ({ life: 0, age: 1, p: V(), v: V(), s0: 1, s1: 1, drag: 0, grav: 0, c: new THREE.Color() }));
    let next = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V();
    for (let i = 0; i < count; i++) { im.setMatrixAt(i, m4.makeScale(0, 0, 0)); im.setColorAt(i, new THREE.Color('#ffffff')); }
    return {
      emit(pos, vel, life, s0, s1, color, drag = 0.6, grav = 0) { const o = P[next]; next = (next + 1) % count; o.p.copy(pos); o.v.copy(vel); o.life = life; o.age = 0; o.s0 = s0; o.s1 = s1; o.drag = drag; o.grav = grav; o.c.set(color); },
      update(dt) {
        for (let i = 0; i < count; i++) {
          const o = P[i]; if (o.age >= o.life) { im.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
          o.age += dt; o.v.multiplyScalar(Math.max(0, 1 - o.drag * dt)); o.v.y -= o.grav * dt; o.p.addScaledVector(o.v, dt);
          const u = Math.min(1, o.age / o.life), s = (o.s0 + (o.s1 - o.s0) * Math.sqrt(u)) * (u > 0.8 ? (1 - u) / 0.2 : 1);
          e.set(i, i * 1.7, 0); q.setFromEuler(e); im.setMatrixAt(i, m4.compose(o.p, q, sc.set(s, s * 0.85, s))); im.setColorAt(i, o.c);
        }
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      },
      clear() { for (const o of P) o.age = o.life = 1; },
    };
  }
  const smoke = particles(1500, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), new THREE.IcosahedronGeometry(1, 1));
  const sparks = particles(260, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), new THREE.IcosahedronGeometry(1, 0));
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const foamRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 6, 48), ringMat); foamRing.rotation.x = Math.PI / 2; foamRing.visible = false; scene.add(foamRing);

  // ---------------------------------------------------------------- deep space: planets
  const S = V(center.x, 7000, center.z);   // where the capsule coasts in orbit, far above the floating world
  const deep = new THREE.Group(); deep.position.copy(S); deep.visible = false; scene.add(deep);
  const planetMat = (tex, extra = {}) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, fog: false, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.08, ...extra });
  const noiseTex = (w, h, base, spots, seed) => texOf(w, h, (x) => { const r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = spots[i % spots.length]; x.globalAlpha = 0.08 + r() * 0.25; x.beginPath(); x.ellipse(r() * w, r() * h, 4 + r() * 40, 3 + r() * 18, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; });
  const giantTex = texOf(512, 256, (x, w, h) => { const r = rng(9); for (let y = 0; y < h; y++) { const t = y / h, b = Math.sin(t * 38 + Math.sin(t * 9) * 2) * 0.5 + 0.5; x.fillStyle = `hsl(${24 + b * 16}, ${45 + b * 25}%, ${52 + b * 22 + (r() - 0.5) * 6}%)`; x.fillRect(0, y, w, 1); } x.fillStyle = 'rgba(190,80,50,.55)'; x.beginPath(); x.ellipse(w * 0.62, h * 0.62, 26, 12, 0, 0, 7); x.fill(); });
  const giant = new THREE.Mesh(new THREE.SphereGeometry(1500, 64, 40), planetMat(giantTex)); giant.position.set(-700, -260, 4300); giant.rotation.z = 0.35; deep.add(giant);
  const ringTex = texOf(512, 8, (x, w) => { for (let i = 0; i < w; i++) { const a = 0.35 + 0.6 * Math.abs(Math.sin(i * 0.09) * Math.sin(i * 0.023)); x.fillStyle = `rgba(236,214,180,${i < 30 || i > w - 12 ? 0 : a})`; x.fillRect(i, 0, 1, 8); } });
  const ringGeo = new THREE.RingGeometry(1900, 3300, 160, 1); { const p = ringGeo.attributes.position, uv = ringGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (d - 1900) / 1400, 0.5); } }
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false })); ring.rotation.set(Math.PI / 2 - 0.32, 0.2, 0); giant.add(ring);
  const redP = new THREE.Mesh(new THREE.SphereGeometry(360, 48, 32), planetMat(noiseTex(256, 128, '#b5523a', ['#7e3424', '#d98a5c', '#6b2a1c'], 3))); redP.position.set(-1900, 520, -2700); deep.add(redP);
  const blueP = new THREE.Mesh(new THREE.SphereGeometry(820, 56, 36), planetMat(noiseTex(256, 128, '#2f6fb8', ['#3f9a6a', '#ffffff', '#1f4f8a', '#6cc0e8'], 5))); blueP.position.set(2400, -700, -5200); deep.add(blueP);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(140, 40, 24), planetMat(noiseTex(128, 64, '#a7a39b', ['#7d7a73', '#c9c5bd'], 8))); moon.position.set(900, 420, 1700); deep.add(moon);

  // ---------------------------------------------------------------- sound: a rumble, wind, beeps
  let snd = null;
  function sound() {
    if (snd) return snd; const ac = game.audio?.(), master = game.master?.(); if (!ac || !master) return null;
    const len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = last * 4 + (Math.random() * 2 - 1) * 0.08; }
    const chain = (type, f, q = 0.7) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return g; };
    snd = { ac, rumble: chain('lowpass', 160), crackle: chain('bandpass', 1400, 0.9), wind: chain('bandpass', 600, 0.6) };
    snd.beep = f => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3); };
    return snd;
  }
  const level = (node, v, tc = 0.15) => snd && node.gain.setTargetAtTime(game.muted ? 0 : v, snd.ac.currentTime, tc);

  // ---------------------------------------------------------------- overlay: captions, title card, skip
  const css = document.createElement('style');
  css.textContent = `
  #flightCap { position:fixed; left:0; right:0; top:42%; text-align:center; z-index:15; pointer-events:none; font:800 clamp(54px, 11vw, 140px)/1 system-ui; color:#fff; letter-spacing:4px; text-shadow:0 6px 30px rgba(0,0,0,.45); opacity:0; transform:scale(1.15); transition:opacity .25s, transform .5s; }
  #flightCap.on { opacity:1; transform:none; } #flightCap.small { font-size:clamp(18px, 2.4vw, 28px); font-weight:600; letter-spacing:6px; top:auto; bottom:14vh; text-transform:uppercase; }
  #flightCard { position:fixed; inset:0; z-index:16; background:#000; display:grid; place-items:center; pointer-events:none; opacity:0; transition:opacity .6s; }
  #flightCard.on { opacity:1; } #flightCard b { font:600 clamp(28px, 5vw, 64px)/1 'Patrick Hand', system-ui; letter-spacing:8px; color:#f4f1e9; opacity:0; transition:opacity .9s .4s; } #flightCard.on b { opacity:1; }
  #flightFlash { position:fixed; inset:0; z-index:16; background:#fff; pointer-events:none; opacity:0; transition:opacity .35s; } #flightFlash.on { opacity:1; transition:opacity .25s; }
  #flightSkip { position:fixed; right:18px; top:calc(11vh + 12px); z-index:17; font:14px ui-monospace, monospace; color:#f4f1e9; background:rgba(0,0,0,.45); border:1px solid rgba(255,255,255,.3); border-radius:6px; padding:6px 10px; cursor:pointer; display:none; }
  body.flying #flightSkip { display:block; }`;
  document.head.appendChild(css);
  const cap = document.createElement('div'); cap.id = 'flightCap'; document.body.appendChild(cap);
  const card = document.createElement('div'); card.id = 'flightCard'; card.innerHTML = '<b>3 HOURS LATER</b>'; document.body.appendChild(card);
  const flash = document.createElement('div'); flash.id = 'flightFlash'; document.body.appendChild(flash);
  const skip = document.createElement('button'); skip.id = 'flightSkip'; skip.textContent = 'Skip ›'; document.body.appendChild(skip);
  let capText = '';
  const caption = (text, small = false) => { if (text === capText) return; capText = text; cap.classList.remove('on'); if (!text) return; setTimeout(() => { cap.textContent = text; cap.classList.toggle('small', small); cap.classList.add('on'); }, 60); };

  // ---------------------------------------------------------------- the flight
  const base = toWorld(0, 0, 1.9);   // the rocket stands on the hold-down ring
  const saved = new Map();
  for (const o of [stage1, upper, capsule]) saved.set(o, { parent: o.parent, pos: o.position.clone(), quat: o.quaternion.clone() });
  function resetRocket() {
    for (const [o, s] of saved) { s.parent.add(o); o.position.copy(s.pos); o.quaternion.copy(s.quat); }
    rocket.position.copy(base); rocket.quaternion.identity(); rocket.visible = true; stage2.visible = true; upper.visible = true;
    flame1.visible = flame2.visible = false; flame1.scale.setScalar(0.001); flame2.scale.setScalar(0.001);
    plasma.visible = false; chutes.visible = false; canopies.forEach(c => c.scale.setScalar(0.001)); armPivot.rotation.y = 0;
    deep.visible = false; foamRing.visible = false; smoke.clear(); sparks.clear(); if (wow) wow.visible = false;
  }
  resetRocket();
  const altAt = tau => tau <= 0 ? 0 : 1.6 * tau * tau + 0.25 * tau * tau * tau;
  const placeOnAscent = (tau) => {
    const alt = altAt(tau), h = 0.00012 * alt * alt;
    rocket.position.copy(base).addScaledVector(outward, h).y += alt;
    const dir = V(0, 1, 0).addScaledVector(outward, 0.00024 * alt).normalize();
    rocket.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  };
  const LZ = landing.clone();   // splashdown in the outer sea
  const T = { ignite: 4.0, liftoff: 6.0, sep: 18.6, burn2: 19.2, space: 21.0, window: 28.0, shoulder: 31.5, card: 35.0, reentry: 38.0, chutes: 45.0, splash: 51.0, fade: 55.0, end: 56.4 };
  let active = false, time = 0, ev = {}, sep = null, shake = 0, endCb = null;
  const camPos = V(), camLook = V();
  function start(done) {
    if (active) return; active = true; time = 0; ev = {}; sep = null; endCb = done;
    resetRocket(); seatPilot(); sound();
    document.body.classList.add('intro', 'cine', 'flying'); setView({ far: 6000, fogNear: 1400, fogFar: 5800, wide: true });
    flash.style.background = '#000'; flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 120);
  }
  function finish() {
    if (!active) return;
    level(snd?.rumble, 0); level(snd?.crackle, 0); level(snd?.wind, 0);
    flash.style.background = '#fff'; flash.classList.add('on'); card.classList.remove('on'); caption('');
    setTimeout(() => {
      active = false; resetRocket(); document.body.classList.remove('intro', 'cine', 'flying'); setView(null);
      camera.fov = 45; camera.updateProjectionMatrix();
      endCb?.(); setTimeout(() => flash.classList.remove('on'), 150);
    }, 420);
  }
  skip.onclick = () => { if (time < T.fade) finish(); };
  const once = (k, fn) => { if (!ev[k]) { ev[k] = true; fn(); } };
  const acc = {}; const emitN = (k, rate, dt) => { acc[k] = (acc[k] || 0) + rate * dt; const n = Math.floor(acc[k]); acc[k] -= n; return n; };
  const noise = (t, k) => Math.sin(t * 13.1 + k) * 0.5 + Math.sin(t * 27.7 + k * 2.3) * 0.3 + Math.sin(t * 51.3 + k * 5.1) * 0.2;

  function update(dt) {
    smoke.update(dt); sparks.update(dt);
    if (!active) return false;
    time += dt; const t = time;
    const wp = V();
    // ---------------- events
    if (t > 1) { const n = 5 - Math.floor(t - 1); if (n >= 1 && n <= 5) { once('c' + n, () => { caption(String(n)); snd?.beep(n === 1 ? 990 : 660); }); } }
    if (t < 1) caption('Vibe Space Center', true);
    once('arm', () => {}); armPivot.rotation.y = -smooth(2.0, 4.5, t) * 1.4;
    if (t > T.ignite) once('ignite', () => { flame1.visible = true; game.sfx.boom?.(); });
    if (t > T.liftoff) once('liftoff', () => { caption('LIFTOFF'); setTimeout(() => caption(''), 1400); });
    if (t > T.liftoff + 2) caption('');
    // ---------------- rocket motion
    if (t < T.sep) {
      const tau = t - T.liftoff;
      // before liftoff the engines build up; the rocket only rises after the clamps release
      placeOnAscent(tau);
      const f = smooth(T.ignite, T.liftoff, t);
      flame1.scale.set((1 + altAt(tau) / 900) * (0.95 + Math.random() * 0.1), f * (0.9 + Math.random() * 0.2) * (1 + tau / 14), (1 + altAt(tau) / 900) * (0.95 + Math.random() * 0.1));
      level(snd?.rumble, 0.9 * f * (1 - smooth(14, T.sep, t) * 0.5)); level(snd?.crackle, 0.35 * f * (1 - smooth(10, T.sep, t)));
      // smoke: billowing sideways along the trench at the pad, then a trail behind the rocket
      flame1.getWorldPosition(wp);
      if (t > T.ignite && tau < 5) for (let i = 0, n = emitN('pad', 120, dt); i < n; i++) { const side = i % 2 ? 1 : -1, sp = 14 + Math.random() * 20; const sideDir = V(outward.z, 0, -outward.x).multiplyScalar(side);
        smoke.emit(base.clone().add(V((Math.random() - 0.5) * 4, -1, (Math.random() - 0.5) * 4)), sideDir.multiplyScalar(sp).add(V((Math.random() - 0.5) * 8, 2 + Math.random() * 6, (Math.random() - 0.5) * 8)), 5 + Math.random() * 3, 2, 7 + Math.random() * 5, Math.random() < 0.5 ? '#f1efe9' : '#d8d5ce', 0.55); }
      if (tau > 0 && altAt(tau) < 2200) for (let i = 0, n = emitN('trail', 60, dt); i < n; i++) smoke.emit(wp.clone().add(V((Math.random() - 0.5) * 2, -6 - Math.random() * 6, (Math.random() - 0.5) * 2)), V((Math.random() - 0.5) * 3, -6, (Math.random() - 0.5) * 3), 6 + Math.random() * 3, 1.8, 6 + altAt(tau) / 260, '#ecebe6', 0.3);
    } else if (t < T.space) {
      // stage separation: the first stage falls away tumbling, the second stage lights
      once('sep', () => {
        scene.attach(stage1); scene.attach(upper); rocket.visible = false;
        const tau = T.sep - T.liftoff, v = 3.2 * tau + 0.75 * tau * tau;
        sep = { tau0: tau, up0: upper.position.clone(), q: upper.quaternion.clone(), dir: V(0, 1, 0).applyQuaternion(upper.quaternion), v1: v, s1: stage1.position.clone() };
        flame1.visible = false; game.sfx.whoosh?.(); level(snd?.rumble, 0.25, 0.3);
      });
      const st = t - T.sep;
      upper.position.copy(sep.up0).addScaledVector(sep.dir, sep.v1 * st + 0.5 * 24 * Math.max(0, st - 0.6) ** 2);
      stage1.position.copy(sep.s1).addScaledVector(sep.dir, sep.v1 * st - 0.5 * 9.8 * st * st - 4 * st);
      stage1.rotateX(dt * 0.35); stage1.rotateZ(dt * 0.12);
      if (t > T.burn2) { flame2.visible = true; const f = smooth(T.burn2, T.burn2 + 0.6, t); flame2.scale.set(1.6 * (0.95 + Math.random() * 0.1), f * (0.9 + Math.random() * 0.2), 1.6 * (0.95 + Math.random() * 0.1)); level(snd?.rumble, 0.35 * f); }
      // little puffs from the separation thrusters
      if (st < 0.5) { upper.getWorldPosition(wp); for (let i = 0, n = emitN('sep', 120, dt); i < n; i++) smoke.emit(wp.clone().add(V((Math.random() - 0.5) * 4, -0.5, (Math.random() - 0.5) * 4)), V((Math.random() - 0.5) * 10, -3, (Math.random() - 0.5) * 10), 1.4, 0.8, 3, '#ffffff', 1); }
    } else if (t < T.card) {
      once('space', () => {
        flash.style.background = '#fff'; flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 250);
        setView({ far: 30000, fogNear: 40000, fogFar: 50000, wide: false });
        deep.visible = true; stage1.visible = false; flame2.visible = false; stage2.visible = false; smoke.clear();
        scene.attach(upper); upper.position.copy(S); upper.quaternion.identity();
        level(snd?.rumble, 0, 0.8); level(snd?.crackle, 0); level(snd?.wind, 0.04, 1.5); game.sfx.chord?.();
      });
      upper.rotation.y = 0.15 * Math.sin((t - T.space) * 0.25); upper.rotation.z = 0.05 * Math.sin((t - T.space) * 0.4);
      deep.rotation.y = (t - T.space) * 0.004;
      // the pilot: hands up, looking all round, leaning to the glass
      if (pilotMixer) {
        pilotMixer.update(dt);
        const w = smooth(T.window + 0.3, T.window + 0.9, t), wt = t - T.window;
        if (pilotBones.r) pilotBones.r.rotation.set(0, 0.75 * w, -1.0 * w + 0.08 * Math.sin(wt * 7) * w);
        if (pilotBones.l) pilotBones.l.rotation.set(0, -0.75 * w, 1.0 * w - 0.08 * Math.sin(wt * 7 + 1) * w);
        if (pilotBones.head) pilotBones.head.rotation.set(-0.22 * w, 0.4 * Math.sin(wt * 0.9) * w, 0.08 * Math.sin(wt * 1.7) * w);
        if (pilotBones.torso) pilotBones.torso.rotation.x = 0.12 * w;
        if (wow) wow.visible = t > T.window + 0.7 && t < T.shoulder;
      }
    } else if (t < T.reentry) {
      once('card', () => { card.classList.add('on'); level(snd?.wind, 0, 0.5); game.sfx.chord?.(); });
    } else if (t < T.splash) {
      once('reentry', () => {
        card.classList.remove('on'); deep.visible = false; if (wow) wow.visible = false;
        setView({ far: 6000, fogNear: 1600, fogFar: 5800, wide: true });
        scene.attach(capsule); upper.visible = false; plasma.visible = true; capsule.quaternion.identity(); capsule.rotation.y = Math.atan2(outward.x, outward.z);
        level(snd?.wind, 0.5, 0.4); level(snd?.crackle, 0.3, 0.4);
      });
      const u = (t - T.reentry) / (T.chutes - T.reentry);
      if (t < T.chutes) {
        const e = 1 - Math.pow(1 - clamp01(u), 2.2);
        capsule.position.copy(LZ).addScaledVector(outward, 520 * (1 - e)).y = 1700 - (1700 - 150) * e;
        capsule.rotation.x = 0.12 * Math.sin(t * 3) * (1 - u); capsule.rotation.z = 0.1 * Math.sin(t * 2.3) * (1 - u);
        const heat = 1 - smooth(0.55, 0.95, u);
        plasma.material.opacity = heat * (0.85 + Math.random() * 0.15); plasma.scale.set(1 + Math.random() * 0.05, 1 + heat * 0.4 + Math.random() * 0.1, 1 + Math.random() * 0.05);
        capsule.getWorldPosition(wp);
        if (heat > 0.05) for (let i = 0, n = emitN('sparks', 200, dt); i < n; i++) sparks.emit(wp.clone().add(V((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5)), V((Math.random() - 0.5) * 6, 30 + Math.random() * 30, (Math.random() - 0.5) * 6), 0.9, 0.9 * heat, 0.1, Math.random() < 0.5 ? '#ffb347' : '#ff6a2b', 0.5);
        if (heat < 0.6 && heat > 0.02) for (let i = 0, n = emitN('wake', 40, dt); i < n; i++) smoke.emit(wp.clone().add(V(0, 8, 0)), V(0, 12, 0), 3, 1.5, 4, '#cfc9c0', 0.8);
        level(snd?.wind, 0.15 + 0.45 * heat); level(snd?.crackle, 0.3 * heat);
      } else {
        once('chutes', () => { plasma.visible = false; chutes.visible = true; game.sfx.whoosh?.(); caption(''); });
        const cu = (t - T.chutes) / (T.splash - T.chutes);
        const dep = smooth(0, 0.22, cu), over = 1 + 0.12 * Math.sin(clamp01(cu / 0.3) * Math.PI);
        canopies.forEach((c, i) => { const k = smooth(0.02 * i, 0.22 + 0.03 * i, cu); c.scale.set(k * over, k, k * over); c.rotation.y = t * 0.2 + i; });
        capsule.position.copy(LZ).y = 150 * (1 - cu) + 0.02;
        capsule.rotation.x = 0.06 * Math.sin(t * 1.3) * dep; capsule.rotation.z = 0.05 * Math.sin(t * 1.1 + 1) * dep;
        updateRisers(); level(snd?.wind, 0.12 * (1 - cu)); level(snd?.crackle, 0);
      }
    } else {
      once('splash', () => {
        game.sfx.splash?.(); game.sfx.boom?.();
        for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 9; smoke.emit(LZ.clone().add(V(Math.cos(a) * 2.5, 0.5, Math.sin(a) * 2.5)), V(Math.cos(a) * sp, 8 + Math.random() * 14, Math.sin(a) * sp), 1.8 + Math.random(), 0.9, 2.6, '#ffffff', 0.4, 16); }
        foamRing.visible = true; foamRing.position.copy(LZ).y = 0.1;
      });
      const su = t - T.splash;
      capsule.position.copy(LZ).y = -0.6 + 0.35 * Math.sin(su * 2.1) * Math.exp(-su * 0.3);
      capsule.rotation.x = 0.08 * Math.sin(su * 1.7) * Math.exp(-su * 0.2); capsule.rotation.z = 0.07 * Math.sin(su * 1.3 + 1) * Math.exp(-su * 0.2);
      // the canopies sag and settle on the water
      const fall = smooth(0.2, 2.4, su);
      canopies.forEach((c, i) => { c.scale.y = (1 - fall * 0.85) * c.scale.x; c.position.y = 26 - fall * 32.5; c.position.x = Math.cos(i * 2.09) * (6.5 + fall * 6); c.position.z = Math.sin(i * 2.09) * (6.5 + fall * 6); });
      updateRisers();
      const rs = 1 + su * 9; foamRing.scale.set(rs, rs, 1); ringMat.opacity = 0.7 * Math.max(0, 1 - su / 3.5);
      if (t > T.fade) once('fade', () => { caption('Welcome home, astronaut.', true); finish(); });
    }

    // ---------------- cameras
    let fov = 45; shake = 0;
    capsule.updateWorldMatrix(true, false);
    const rocketPos = (t < T.sep ? rocket.position : upper.position).clone();
    if (t < 3.5) {   // wide: the rocket on the pad, the arm swinging away
      const u = t / 3.5; camPos.copy(toWorld(58 - 8 * u, 46 - 6 * u, 10 + 2 * u)); camLook.copy(toWorld(0, 0, 24));
    } else if (t < T.liftoff) {   // low by the engines: ignition
      const u = (t - 3.5) / 2.5; camPos.copy(toWorld(10 - u, 13 - u, 2.6)); camLook.copy(base.clone().add(V(0, 14 + u * 4, 0))); fov = 55; shake = smooth(T.ignite, T.liftoff, t) * 0.25;
    } else if (t < 9.0) {   // from the ground, tilting up to follow it
      camPos.copy(toWorld(30, 34, 2.2)); camLook.copy(rocketPos).add(V(0, 24, 0)); fov = 42 - (t - T.liftoff) * 3; shake = 0.35 * (1 - smooth(6.5, 9, t)) + 0.08;
    } else if (t < 13.0) {   // chase: below and beside it, the island falling away
      camPos.copy(rocketPos).add(V(16, -22 - (t - 9) * 3, 18)); camLook.copy(rocketPos).add(V(0, 30, 0)); fov = 50; shake = 0.12;
    } else if (t < T.sep) {   // wide: the whole floating world and the rocket's trail
      const u = (t - 13) / (T.sep - 13); camPos.copy(center).addScaledVector(outward, -760).add(V(0, 420 + u * 160, 0)).add(V(outward.z, 0, -outward.x).multiplyScalar(-480)); camLook.copy(center).lerp(rocketPos, 0.6 + 0.2 * u); fov = 40;
    } else if (t < T.space) {   // close: separation
      const p = upper.position; camPos.copy(p).add(V(11, -7 + (t - T.sep) * 2, 13)); camLook.copy(p).add(V(0, -2, 0)); fov = 48; shake = t < T.sep + 0.4 ? 0.3 : 0.05;
    } else if (t < T.window) {   // orbit among the planets
      const u = (t - T.space) / (T.window - T.space), a = -2.6 + u * 1.5;
      const cp = capsule.getWorldPosition(V()); camPos.copy(cp).add(V(Math.sin(a) * 30, 5 - u * 4, Math.cos(a) * 30)); camLook.copy(cp).add(V(0, -2, 0)); fov = 50;
    } else if (t < T.shoulder) {   // outside the window, pushing in on your face
      const u = easeInOut((t - T.window) / (T.shoulder - T.window));
      camPos.copy(capsule.localToWorld(V(0.3 - u * 0.2, 1.8 - u * 0.1, 5.4 - u * 1.9))); camLook.copy(capsule.localToWorld(V(0, 1.62, 1.2))); fov = 40;
    } else if (t < T.card) {   // over your shoulder: the ringed giant through the glass
      const u = easeInOut((t - T.shoulder) / (T.card - T.shoulder));
      camPos.copy(capsule.localToWorld(V(0.55 - u * 0.2, 2.25 - u * 0.1, -0.35 + u * 0.3))); camLook.copy(capsule.localToWorld(V(-0.1, 1.55, 8))); fov = 52;
    } else if (t < T.reentry) {
      camPos.copy(S).add(V(0, 0, 40)); camLook.copy(S);
    } else if (t < 42) {   // riding the fireball down
      const p = capsule.position; camPos.copy(p).add(V(13, 14, 16)); camLook.copy(p).add(V(0, -40, 0)); fov = 55; shake = 0.25 * (1 - smooth(38, 42, t)) + 0.08;
    } else if (t < 45.5) {   // wide from the rim: the capsule streaking down past the waterfalls
      camPos.copy(LZ).addScaledVector(outward, 260).add(V(outward.z * 160, 90, -outward.x * 160)); camLook.copy(capsule.position); fov = 38;
    } else if (t < 50.5) {   // under the canopies
      const p = capsule.position; camPos.copy(LZ).add(V(outward.z * 34, Math.max(6, p.y - 30), -outward.x * 34)).addScaledVector(outward, -20); camLook.copy(p).add(V(0, 14, 0)); fov = 50;
    } else {   // splashdown, with the edge of the world behind
      const u = (t - 50.5) / 5; camPos.copy(LZ).addScaledVector(outward, -30 - u * 6).add(V(outward.z * 18, 4.5 + u, -outward.x * 18)); camLook.copy(LZ).addScaledVector(outward, 6).add(V(0, 2, 0)); fov = 46; shake = t < T.splash + 0.6 ? 0.25 : 0;
    }
    camera.position.copy(camPos).add(V(noise(t, 1), noise(t, 2), noise(t, 3)).multiplyScalar(shake));
    camera.lookAt(camLook);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
    return true;
  }

  return { start, update, gate, arrive, arriveFace, active: () => active, time: () => time, T, center, objects: { site, rocket, capsule, upper, stage1, chutes, deep, pilot: () => pilot } };
}
