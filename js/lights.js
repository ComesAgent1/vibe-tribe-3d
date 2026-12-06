// Lamps that really light things up at night. Every lamp in the world is a "source": lamp models
// (street lights, floor lamps) are found by model id, anything else opts in with
// userData.light = { color, power, range, flicker, y }. A fixed pool of real PointLights (fixed so
// shaders never recompile) is handed to the sources nearest the camera a few times a second; every
// source also gets a cheap glow on the ground beneath it and a halo round the bulb, so lamps far
// away still read as lit.
import * as THREE from 'three';

const LAMP_MODELS = {
  streetlight: { color: '#ffd59a', power: 60, range: 20, top: 0.25, h: 4.2 },
  lamp_floor: { color: '#ffd9a0', power: 22, range: 11, top: 0.3, h: 1.6 },
  f_lampRoundFloor: { color: '#ffd9a0', power: 18, range: 9, top: 0.25, h: 1.5 },
};

export function createLights({ scene, ground, touch = false }) {
  const N = touch ? 5 : 10;
  const pool = [];
  for (let i = 0; i < N; i++) { const l = new THREE.PointLight('#ffd9a0', 0, 16, 1.5); l.castShadow = false; scene.add(l); pool.push({ l, src: null }); }

  const glowTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  // sources: { obj, local: Vector3 (bulb position in obj space), color, power, range, flicker, pos (world, refreshed) }
  const sources = [], known = new Map();
  const MAX = 900;
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: true }), MAX);
  pools.count = 0; pools.frustumCulled = false; pools.renderOrder = 1; scene.add(pools);
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MAX * 3), 3));
  haloGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(MAX * 3), 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ size: 2.4, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, sizeAttenuation: true }));
  halos.frustumCulled = false; halos.renderOrder = 2; scene.add(halos);

  const box = new THREE.Box3(), inv = new THREE.Matrix4(), tmp = new THREE.Vector3();
  function register(o) {
    if (known.has(o)) return;
    let spec = o.userData.light;
    let local;
    if (!spec && LAMP_MODELS[o.userData.model]) {
      spec = LAMP_MODELS[o.userData.model];
      // the bulb: near the top of the model, measured in the model's own space
      o.updateWorldMatrix(true, true); box.setFromObject(o); inv.copy(o.matrixWorld).invert();
      local = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y - spec.top, (box.min.z + box.max.z) / 2).applyMatrix4(inv);
      if (box.isEmpty() || box.max.y - box.min.y < 0.5 || !Number.isFinite(local.y)) local.set(0, spec.h, 0);   // a model with no size yet: assume a standard height
    }
    if (!spec) return;
    const s = { obj: o, local: local || new THREE.Vector3(0, spec.y || 0, 0), color: new THREE.Color(spec.color || '#ffd9a0'), power: spec.power || 20, range: spec.range || 10, flicker: !!spec.flicker, pos: new THREE.Vector3(), floor: 0 };
    known.set(o, s); sources.push(s);
  }
  const attached = o => { while (o) { if (o === scene) return true; o = o.parent; } return false; };
  const shown = o => { while (o && o !== scene) { if (!o.visible) return false; o = o.parent; } return !!o; };

  // look through the whole scene for lamps (call after the world is built and whenever rooms change)
  function scan() {
    for (let i = sources.length - 1; i >= 0; i--) if (!attached(sources[i].obj)) { known.delete(sources[i].obj); sources.splice(i, 1); }
    scene.traverse(o => { if (o.userData.light || LAMP_MODELS[o.userData.model]) register(o); });
    refresh();
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color();
  // world positions, ground glows and halos
  function refresh() {
    const n = Math.min(sources.length, MAX), pa = haloGeo.attributes.position, ca = haloGeo.attributes.color;
    for (let i = 0; i < n; i++) {
      const s = sources[i]; s.obj.updateWorldMatrix(true, false); s.pos.copy(s.local).applyMatrix4(s.obj.matrixWorld);
      // the floor round the lamp, not the top of the lamp's own post
      s.floor = Math.min(...[[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([dx, dz]) => ground(s.pos.x + dx, s.pos.z + dz, s.pos.y - 0.2)));
      const r = s.range * 0.6 * (shown(s.obj) ? 1 : 0);
      pools.setMatrixAt(i, m4.compose(tmp.set(s.pos.x, s.floor + 0.06, s.pos.z), q, sc.set(r * 2, 1, r * 2)));
      pools.setColorAt(i, col.copy(s.color).multiplyScalar(0.55));
      const hidden = r === 0;
      pa.setXYZ(i, s.pos.x, hidden ? -9999 : s.pos.y, s.pos.z); ca.setXYZ(i, s.color.r, s.color.g, s.color.b);
    }
    pools.count = n; pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
    pa.needsUpdate = ca.needsUpdate = true; haloGeo.setDrawRange(0, n);
  }

  let pickT = 0, refreshT = 0, scanT = 0, on = 0;
  function update(dt, t, focus, nightK) {
    scanT -= dt; if (scanT <= 0) { scanT = 8; scan(); }   // rooms and homes come and go
    const target = THREE.MathUtils.smoothstep(nightK, 0.12, 0.55);
    on = target;
    pools.material.opacity = on * 0.7; halos.material.opacity = on;
    pools.visible = halos.visible = on > 0.01;
    refreshT -= dt; if (refreshT <= 0 && on > 0.01) { refreshT = 1.5; refresh(); }
    pickT -= dt;
    if (pickT <= 0) {
      pickT = 0.25;
      // the nearest lit, visible sources get the real lights
      const cand = [];
      if (on > 0.01) for (const s of sources) { const d = s.pos.distanceToSquared(focus); if (d < 110 * 110 && shown(s.obj)) cand.push([d, s]); }
      cand.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < N; i++) {
        const p = pool[i], s = cand[i]?.[1] || null; p.src = s;
        if (s) { p.l.color.copy(s.color); p.l.distance = s.range * 1.6; p.l.position.copy(s.pos); }
      }
    }
    for (const p of pool) {
      const s = p.src; if (!s) { p.l.intensity = 0; continue; }
      if (s.flicker) { s.obj.updateWorldMatrix(true, false); p.l.position.copy(s.local).applyMatrix4(s.obj.matrixWorld); }
      p.l.intensity = s.power * on * (s.flicker ? 0.85 + 0.15 * Math.sin(t * 17 + s.pos.x) * Math.sin(t * 7.3) : 1);
    }
  }
  return { scan, update, count: () => sources.length, active: () => pool.filter(p => p.src && p.l.intensity > 0).length, sources: () => sources };
}
