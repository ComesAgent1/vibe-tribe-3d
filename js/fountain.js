// The Tribe Center fountain: an octagonal stone basin with a turquoise mosaic band, a two-tier
// pedestal whose bowls spill water curtains, eight gold spouts arcing jets into the pool, a
// centre jet, rippling water and coins on the tiled floor. Everything moving is shader-driven
// (one time uniform), so it costs no CPU per frame. toss() throws a wishing coin in.
import * as THREE from 'three';

const R_OUT = 3.1, R_IN = 2.7, WATER_Y = 0.56, LOW_Y = 1.74, UP_Y = 2.66, SPOUT_R = 2.68, LAND_R = 1.82, G = -9.8;

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const lathe = (pts, segs, mat) => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs); g.rotateY(Math.PI / segs);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
};

export function buildFountain({ stone, stone2, gold }) {
  const group = new THREE.Group();
  const uniforms = { time: { value: 0 } };

  // ---- paving: a mosaic rosette the basin sits on
  const rosette = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#e6d8bb'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2);
    for (let ring = 0; ring < 7; ring++) {
      const r0 = 150 + ring * 15, n = 24 + ring * 4;
      for (let i = 0; i < n; i++) {
        const a = (i + (ring % 2) * 0.5) / n * Math.PI * 2;
        x.fillStyle = ring === 3 ? '#f2c06b' : (i + ring) % 3 === 0 ? '#3aa6a0' : (i % 2 ? '#d9c7a2' : '#efe3c8');
        x.save(); x.rotate(a); x.fillRect(r0, -5, 13, 10); x.restore();
      }
    }
    x.strokeStyle = '#b89f74'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 252, 0, 7); x.stroke();
  });
  const pave = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rosette, roughness: 0.9 }));
  pave.position.y = 0.06; pave.receiveShadow = true; group.add(pave);

  // ---- octagonal basin: rounded lip, inner wall, a tiled floor with old coins on it
  const basin = lathe([[0.01, 0], [R_OUT + 0.15, 0], [R_OUT + 0.15, 0.12], [R_OUT, 0.18], [R_OUT, 0.58], [R_OUT + 0.08, 0.64], [R_OUT + 0.06, 0.74],
    [R_OUT - 0.1, 0.8], [R_IN + 0.05, 0.76], [R_IN, 0.7], [R_IN, 0.16], [0.01, 0.16]], 8, stone);
  group.add(basin);
  const band = canvasTex(256, 64, (x, w, h) => {
    x.fillStyle = '#1f8f8a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#3fc1b4' : '#2aa39b'; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }
    x.fillStyle = '#f2c06b'; x.fillRect(0, 0, w, 4); x.fillRect(0, h - 4, w, 4);
    for (let i = 0; i < 4; i++) { x.save(); x.translate(i * 64 + 32, 32); x.rotate(Math.PI / 4); x.fillRect(-9, -9, 18, 18); x.restore(); }
  });
  band.wrapS = THREE.RepeatWrapping; band.repeat.set(8, 1);
  const bandMesh = new THREE.Mesh(new THREE.CylinderGeometry(R_OUT + 0.012, R_OUT + 0.012, 0.26, 8, 1, true).rotateY(Math.PI / 8), new THREE.MeshStandardMaterial({ map: band, roughness: 0.5 }));
  bandMesh.position.y = 0.38; group.add(bandMesh);
  const floorTex = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#17656b'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i * 7 + j * 3) % 5 === 0 ? '#2b8f8c' : (i + j) % 2 ? '#1d7479' : '#1a6b71'; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    for (let k = 0; k < 26; k++) {   // coins people already threw
      const a = k * 2.39, r = 70 + (k * 53) % 170;
      x.fillStyle = k % 4 ? '#e8b85a' : '#c9cfd4'; x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, 7, 6, a, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(w / 2 + Math.cos(a) * r - 2, w / 2 + Math.sin(a) * r - 3, 3, 2);
    }
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R_IN, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 8), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  floor.position.y = 0.17; floor.receiveShadow = true; group.add(floor);

  // ---- pedestal: plinth, baluster, lower bowl, stem, upper bowl, gold finial
  group.add(lathe([[0.01, 0.16], [0.75, 0.16], [0.75, 0.32], [0.55, 0.4], [0.42, 0.62], [0.52, 0.9], [0.4, 1.15], [0.26, 1.32], [0.3, 1.42], [0.01, 1.42]], 16, stone));
  group.add(lathe([[0.01, 1.38], [0.3, 1.38], [0.75, 1.46], [1.25, 1.6], [1.52, 1.76], [1.56, 1.84], [1.42, 1.86], [1.36, 1.8], [0.01, 1.68]], 16, stone2));
  group.add(lathe([[0.01, 1.7], [0.2, 1.7], [0.26, 1.85], [0.17, 2.1], [0.22, 2.32], [0.14, 2.45], [0.01, 2.45]], 12, stone));
  group.add(lathe([[0.01, 2.42], [0.22, 2.42], [0.55, 2.55], [0.8, 2.7], [0.82, 2.76], [0.72, 2.78], [0.68, 2.72], [0.01, 2.62]], 16, stone2));
  for (const [y, r] of [[1.86, 1.47], [2.78, 0.77]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 32).rotateX(Math.PI / 2), gold); t.position.y = y; group.add(t); }
  const finial = new THREE.Group(); finial.position.y = 2.8; group.add(finial);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.35, 8), gold); stem.position.y = 0.17; finial.add(stem);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), gold); gem.scale.y = 1.4; gem.position.y = 0.55; finial.add(gem);

  // ---- eight gold spouts on the rim, aimed at the middle
  const spoutGeo = new THREE.CylinderGeometry(0.05, 0.09, 0.32, 8).rotateX(Math.PI / 2);
  const spouts = [];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2, s = new THREE.Group();
    s.position.set(Math.cos(a) * SPOUT_R, 0.86, Math.sin(a) * SPOUT_R); s.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gold); s.add(base);
    const nose = new THREE.Mesh(spoutGeo, gold); nose.position.set(0, 0.05, 0.18); nose.rotation.x = -0.5; s.add(nose);
    group.add(s); spouts.push({ a, mouth: new THREE.Vector3(Math.cos(a) * (SPOUT_R - 0.32), 1.0, Math.sin(a) * (SPOUT_R - 0.32)) });
  }

  // ---- water surfaces: turquoise depth, ripple rings where jets land and curtains fall, glints, foam at the wall
  const landings = spouts.map(s => new THREE.Vector2(Math.cos(s.a) * LAND_R, Math.sin(s.a) * LAND_R));
  function waterMat(rings, curtainR, edgeR) {
    return new THREE.ShaderMaterial({
      uniforms: { ...uniforms, rings: { value: rings.length ? rings : [new THREE.Vector2(99, 99)] }, curtainR: { value: curtainR }, edgeR: { value: edgeR } },
      transparent: true, depthWrite: false,
      defines: { NR: Math.max(1, rings.length) },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float time, curtainR, edgeR; uniform vec2 rings[NR]; varying vec2 vP;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){
          float r = length(vP);
          float w = 0.0;
          for (int i = 0; i < NR; i++) { float d = length(vP - rings[i]); w += smoothstep(0.38, 0.46, abs(fract(d * 2.2 - time * 1.6) - 0.5)) * (1.0 - smoothstep(0.05, 0.9, d)); }
          float c = abs(r - curtainR); w += smoothstep(0.38, 0.46, abs(fract(c * 2.6 - time * 1.3) - 0.5)) * (1.0 - smoothstep(0.0, 1.0, c)) * step(0.01, curtainR);
          float sw = sin(vP.x * 3.1 + time * 1.1) * sin(vP.y * 2.7 - time * 0.9);
          vec3 deep = vec3(0.13, 0.55, 0.62), light = vec3(0.42, 0.84, 0.86);
          vec3 col = mix(deep, light, 0.35 + 0.25 * sw + 0.25 * smoothstep(edgeR * 0.4, edgeR, r));
          col = mix(col, vec3(0.93, 0.99, 1.0), clamp(w, 0.0, 1.0) * 0.75);
          vec2 cell = floor(vP * 9.0); float g = step(0.985, hash(cell + floor(time * 2.0)));
          col += g * 0.6;
          float foam = smoothstep(edgeR - 0.18, edgeR - 0.02, r) * (0.6 + 0.4 * sin(atan(vP.y, vP.x) * 18.0 + time * 2.0));
          col = mix(col, vec3(0.96, 0.99, 1.0), foam * 0.7);
          gl_FragColor = vec4(col, 0.82 + 0.15 * clamp(w + foam, 0.0, 1.0));
        }`,
    });
  }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(R_IN, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 8), waterMat(landings, 1.62, R_IN * 0.93));
  pool.position.y = WATER_Y; group.add(pool);
  const low = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2), waterMat([], 0.8, 1.4)); low.position.y = LOW_Y; group.add(low);
  const up = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2), waterMat([new THREE.Vector2(0, 0)], 0, 0.7)); up.position.y = UP_Y; group.add(up);

  // ---- water curtains spilling over both bowl lips: streaks scrolling down
  const curtainMat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; varying vec2 vUv;
      void main(){
        float s = sin(vUv.x * 160.0) * 0.5 + 0.5;
        float flow = sin(vUv.x * 61.0 + (vUv.y * 9.0 + time * 6.0)) * 0.5 + 0.5;
        float a = (0.28 + 0.4 * s * flow) * smoothstep(0.0, 0.08, 1.0 - vUv.y) * (0.55 + 0.45 * vUv.y);
        vec3 col = mix(vec3(0.55, 0.88, 0.92), vec3(0.97, 1.0, 1.0), s * flow);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const curtain = (pts) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40); const m = new THREE.Mesh(g, curtainMat); m.renderOrder = 2; return m; };
  group.add(curtain([[1.62, WATER_Y], [1.6, 1.0], [1.57, 1.5], [1.59, 1.86]]));   // lower bowl -> pool (lathe v runs bottom to top)
  group.add(curtain([[0.86, LOW_Y], [0.84, 2.2], [0.82, 2.5], [0.83, 2.78]]));   // upper bowl -> lower bowl

  // ---- droplets: every jet is a parabola evaluated on the GPU from (start, velocity, phase, life)
  const start = [], vel = [], phase = [], life = [], size = [];
  const push = (s, v, ph, l, sz) => { start.push(s.x, s.y, s.z); vel.push(v.x, v.y, v.z); phase.push(ph); life.push(l); size.push(sz); };
  for (const s of spouts) {   // arcs from each spout to its landing point
    const to = new THREE.Vector3(landings[spouts.indexOf(s)].x, WATER_Y, landings[spouts.indexOf(s)].y), T = 0.7;
    const v = to.clone().sub(s.mouth).divideScalar(T); v.y = (to.y - s.mouth.y - 0.5 * G * T * T) / T;
    for (let i = 0; i < 46; i++) push(s.mouth, v.clone().multiplyScalar(1 + (i % 5 - 2) * 0.008), i / 46 * T, T, 0.11 + (i % 3) * 0.02);
    for (let i = 0; i < 12; i++) {   // splash where it lands
      const a = i / 12 * Math.PI * 2, sv = new THREE.Vector3(Math.cos(a) * 0.7, 1.6 + (i % 3) * 0.4, Math.sin(a) * 0.7);
      push(to, sv, i / 12 * 0.42, 0.42, 0.08);
    }
  }
  for (let i = 0; i < 70; i++) {   // centre jet: up out of the finial, back into the top bowl
    const a = i * 2.39, sp = 0.2 + (i % 4) * 0.1, vy = 4.0 + (i % 3) * 0.2, y0 = 3.7;
    const T = (vy + Math.sqrt(vy * vy - 2 * G * (y0 - UP_Y))) / -G;   // until it is back down at the top bowl's water
    push(new THREE.Vector3(0, y0, 0), new THREE.Vector3(Math.cos(a) * sp, vy, Math.sin(a) * sp), i / 70 * T, T, 0.12);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(start, 3));
  pg.setAttribute('vel', new THREE.Float32BufferAttribute(vel, 3));
  pg.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
  pg.setAttribute('life', new THREE.Float32BufferAttribute(life, 1));
  pg.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
  const drops = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, scale: { value: 600 } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float time, scale; attribute vec3 vel; attribute float phase, life, size; varying float vA;
      void main(){
        float t = mod(time + phase, life);
        vec3 p = position + vel * t + vec3(0.0, -4.9 * t * t, 0.0);
        vA = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(life * 0.75, life, t));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        vec3 c = mix(vec3(0.98, 1.0, 1.0), vec3(0.55, 0.86, 0.92), smoothstep(0.1, 0.5, r));
        gl_FragColor = vec4(c, vA * (1.0 - smoothstep(0.3, 0.5, r)) * 0.95); }`,
  }));
  drops.frustumCulled = false; drops.renderOrder = 3; group.add(drops);

  // ---- wishing coins: thrown from the player, plop in, sink, stay a while
  const coinGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.015, 14), coinMat = new THREE.MeshStandardMaterial({ color: '#f2c06b', metalness: 0.8, roughness: 0.25, emissive: '#5a3c08', emissiveIntensity: 0.3 });
  const coins = [];
  function toss(fromLocal) {   // fromLocal: thrower position in the fountain's local space
    const a = Math.random() * Math.PI * 2, r = 0.9 + Math.random() * 1.4, to = new THREE.Vector3(Math.cos(a) * r, WATER_Y, Math.sin(a) * r);
    const from = fromLocal.clone().setY(fromLocal.y + 1.1), T = 0.75;
    const v = to.clone().sub(from).divideScalar(T); v.y = (to.y - from.y - 0.5 * G * T * T) / T;
    const m = new THREE.Mesh(coinGeo, coinMat); m.position.copy(from); group.add(m);
    coins.push({ m, v, t: 0, state: 'fly', spin: 10 + Math.random() * 8 });
    if (coins.length > 30) { const old = coins.shift(); group.remove(old.m); }
    return T;
  }

  let last = 0;
  function update(t) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    uniforms.time.value = t;
    finial.rotation.y = t * 0.5;
    for (const c of coins) {
      c.t += dt;
      if (c.state === 'fly') {
        c.v.y += G * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.spin * dt;
        if (c.m.position.y <= WATER_Y && c.v.y < 0) { c.state = 'sink'; c.m.position.y = WATER_Y; }
      } else if (c.state === 'sink') {   // slow, wobbling sink to the floor
        c.m.position.y = Math.max(0.185, c.m.position.y - dt * 0.35);
        c.m.rotation.x = THREE.MathUtils.lerp(c.m.rotation.x, 0, dt * 3); c.m.rotation.z = Math.sin(c.t * 7) * 0.3 * (c.m.position.y - 0.185);
        if (c.m.position.y <= 0.185) c.state = 'rest';
      }
    }
  }
  // octagonal footprint as three overlapping boxes (local coords)
  const colliders = [[2.9, 1.2], [1.2, 2.9], [2.15, 2.15]];
  return { group, update, toss, colliders, animated: [finial] };
}
