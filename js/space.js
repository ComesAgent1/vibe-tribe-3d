// The world floats in space: the whole river and its far bank sit on a disc of rock, the outer sea
// pours off the rim in waterfalls, broken slabs and asteroids drift round it, a few grassy rocks
// hover nearby, and the sky is a nebula with stars and a glowing sun. setTone() follows the day
// and night clock: warm pink and gold by day, deep violet at night, with stars always out.
import * as THREE from 'three';

export const BANK = 352, RIM = 440;

// tiny deterministic random so the scene is the same every load
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function createSpace({ scene, PC, spawn }) {
  const rand = rng(4721);
  const root = new THREE.Group(); root.position.set(PC.x, 0, PC.z); scene.add(root);

  // ---------------------------------------------------------------- sky: nebula, stars, sun
  const sunDir = new THREE.Vector3(0.62, 0.22, -0.75).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uNight: { value: 0 }, uDusk: { value: 0 }, uHorizon: { value: new THREE.Color('#e7d2ec') }, uSun: { value: sunDir }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: `
      uniform float uNight, uDusk, uTime; uniform vec3 uHorizon, uSun; varying vec3 vDir;
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float sunAmt = max(dot(d, uSun), 0.0);
        // day: violet to magenta to peach towards the sun; night: indigo to violet
        vec3 dayA = vec3(0.36, 0.20, 0.62), dayB = vec3(0.86, 0.42, 0.66), dayC = vec3(1.0, 0.72, 0.52);
        vec3 nightA = vec3(0.05, 0.04, 0.14), nightB = vec3(0.22, 0.10, 0.36), nightC = vec3(0.45, 0.22, 0.48);
        float n = fbm(d * 2.6 + vec3(0.0, uTime * 0.004, 0.0));
        float n2 = fbm(d * 6.0 - 3.1);
        vec3 A = mix(dayA, nightA, uNight), B = mix(dayB, nightB, uNight), C = mix(dayC, nightC, uNight);
        vec3 col = mix(A, B, smoothstep(0.35, 0.75, n) * 0.85);
        col = mix(col, C, pow(sunAmt, 3.0) * (0.75 - 0.4 * uNight) + uDusk * 0.25 * smoothstep(0.4, 0.8, n2));
        col *= 0.75 + 0.5 * n2;
        // dust lanes
        col *= 1.0 - 0.35 * smoothstep(0.55, 0.7, fbm(d * 4.0 + 7.0));
        // stars: sparse cells, a few bright ones, always there and brighter at night
        vec3 sp = d * 220.0; vec3 cell = floor(sp); float r = h3(cell);
        float star = step(0.985, r) * smoothstep(0.42, 0.0, length(fract(sp) - 0.5)) * (0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 40.0));
        col += vec3(1.0, 0.95, 0.9) * star * (0.55 + 0.9 * uNight);
        // the sun: a hot core and a wide halo
        col += vec3(1.0, 0.9, 0.75) * (pow(sunAmt, 900.0) * 3.0 + pow(sunAmt, 40.0) * (0.5 - 0.3 * uNight));
        // near the horizon the sky melts into the fog colour, so distant land blends in
        float band = exp(-abs(d.y + 0.02) * 9.0);
        col = mix(col, uHorizon, band * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; sky.scale.setScalar(500); scene.add(sky);

  // ---------------------------------------------------------------- the disc underneath: layered rock tapering to a point
  const rockCols = [new THREE.Color('#b0644a'), new THREE.Color('#8c4a3a'), new THREE.Color('#6e3a32'), new THREE.Color('#4f2b2c')];
  const under = new THREE.ConeGeometry(RIM + 2, 230, 72, 14, true); under.rotateX(Math.PI); under.translate(0, -115 - 6, 0);
  { const p = under.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), depth = -y;
      const k = depth < 8 ? 1 : 1 + 0.08 * Math.sin(a * 7 + depth * 0.05) + 0.06 * Math.sin(a * 13 - depth * 0.11) + (rand() - 0.5) * 0.08;
      p.setX(i, x * k); p.setZ(i, z * k);
      const band = Math.floor(depth / 26 + Math.sin(a * 3) * 0.6) % 4, c = rockCols[(band + 4) % 4].clone().multiplyScalar(0.85 + rand() * 0.3);
      col.push(c.r, c.g, c.b);
    }
    under.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); under.computeVertexNormals(); }
  const underMesh = new THREE.Mesh(under, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  root.add(underMesh);
  // the rim's edge: a band of rock just under the water line
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(RIM + 1.5, RIM + 2.5, 8, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#9a5a44', roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  lip.position.y = -4.1; root.add(lip);

  // ---------------------------------------------------------------- waterfalls all round, broken by rocky outcrops
  const fallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uNight: { value: 0 } }]),
    vertexShader: `varying vec2 vUv; #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <(\w+)>/g, '\n#include <$1>\n'),
    fragmentShader: `uniform float uTime, uNight; varying vec2 vUv; #include <fog_pars_fragment>
      float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){
        float y = 1.0 - vUv.y;                               // 0 at the lip, 1 at the bottom
        float col = floor(vUv.x * 900.0), r = h(col);
        float streak = fract(y * (2.0 + r * 2.5) - uTime * (0.45 + r * 0.35) + r * 7.0);
        float s = smoothstep(0.0, 0.25, streak) * smoothstep(1.0, 0.55, streak);
        vec3 deep = mix(vec3(0.35, 0.72, 0.86), vec3(0.18, 0.28, 0.48), uNight);
        vec3 c = mix(deep, vec3(1.0), 0.35 + 0.55 * s + 0.4 * smoothstep(0.08, 0.0, y));
        float a = (0.92 - 0.25 * s) * smoothstep(1.0, 0.45, y) * (0.75 + 0.25 * r);
        gl_FragColor = vec4(c * mix(1.0, 0.55, uNight), a);
        #include <fog_fragment>
      }`.replace(/#include <(\w+)>/g, '\n#include <$1>\n'),
  });
  const gaps = [];   // outcrop angles
  const N = 11;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2 + 0.15, len = Math.PI * 2 / N - 0.16 - rand() * 0.06;
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(RIM + 2.6, RIM + 9, 150, 48, 1, true, a0, len), fallMat);
    curtain.position.y = -75 + 0.2; curtain.renderOrder = 2; root.add(curtain);
    gaps.push(a0 + len + 0.08);
  }
  // white water at the lip
  const foam = new THREE.Mesh(new THREE.TorusGeometry(RIM + 1.6, 1.1, 6, 160), new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.6, transparent: true, opacity: 0.85 }));
  foam.rotation.x = Math.PI / 2; foam.position.y = 0.15; root.add(foam);

  // broken slabs sticking out over the drop, in the gaps between the falls and along the rim
  const slabMat = new THREE.MeshStandardMaterial({ color: '#a9604a', roughness: 1, flatShading: true });
  const slabTop = new THREE.MeshStandardMaterial({ color: '#c98a64', roughness: 1, flatShading: true });
  const slabs = new THREE.Group(); root.add(slabs);
  const makeSlab = (w, d, h) => {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(1, 0.8, 1, 7, 1); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * (0.8 + rand() * 0.4)); p.setZ(i, p.getZ(i) * (0.8 + rand() * 0.4)); }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, slabMat); body.scale.set(w, h, d); g.add(body);
    const top = new THREE.Mesh(geo, slabTop); top.scale.set(w * 0.96, 0.3, d * 0.96); top.position.y = h / 2; g.add(top);
    return g;
  };
  for (const a of gaps) {
    const s = makeSlab(10 + rand() * 8, 7 + rand() * 5, 5 + rand() * 4);
    s.position.set(Math.cos(a) * (RIM + 4), -1.5 - rand() * 2, Math.sin(a) * (RIM + 4)); s.rotation.set((rand() - 0.5) * 0.25, -a, (rand() - 0.5) * 0.3); slabs.add(s);
  }
  for (let i = 0; i < 16; i++) {   // more chunks breaking away, lower down and further out
    const a = rand() * Math.PI * 2, r = RIM + 14 + rand() * 40;
    const s = makeSlab(4 + rand() * 9, 3 + rand() * 6, 2 + rand() * 4);
    s.position.set(Math.cos(a) * r, -10 - rand() * 60, Math.sin(a) * r); s.rotation.set(rand() * 0.6, rand() * 6, rand() * 0.6); slabs.add(s);
  }

  // ---------------------------------------------------------------- asteroids drifting round the disc
  const AST = 260;
  const astGeo = new THREE.DodecahedronGeometry(1, 0);
  const asteroids = new THREE.InstancedMesh(astGeo, new THREE.MeshStandardMaterial({ color: '#8a4f3e', roughness: 1, flatShading: true }), AST);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const astData = [];
  for (let i = 0; i < AST; i++) {
    const near = i < 90;
    const a = rand() * Math.PI * 2, r = near ? RIM + 10 + rand() * 70 : RIM + 60 + rand() * 260;
    const y = near ? -20 - rand() * 120 + rand() * 30 : -160 + rand() * 300, s = near ? 0.8 + rand() * 4 : 1.5 + rand() * 9;
    astData.push({ a, r, y, s, rx: rand() * 6, ry: rand() * 6, spin: (rand() - 0.5) * 0.3, drift: 0.004 + rand() * 0.01 });
  }
  const tintCol = new THREE.Color();
  astData.forEach((d, i) => { asteroids.setColorAt(i, tintCol.setHSL(0.03 + rand() * 0.04, 0.35 + rand() * 0.2, 0.25 + rand() * 0.2)); });
  root.add(asteroids);
  function placeAsteroids(t) {
    astData.forEach((d, i) => {
      const a = d.a + t * d.drift;
      m4.compose(v.set(Math.cos(a) * d.r, d.y + Math.sin(t * 0.3 + i) * 0.6, Math.sin(a) * d.r), q.setFromEuler(e.set(d.rx + t * d.spin, d.ry + t * d.spin * 0.7, 0)), sc.set(d.s, d.s * (0.7 + (i % 5) * 0.08), d.s));
      asteroids.setMatrixAt(i, m4);
    });
    asteroids.instanceMatrix.needsUpdate = true;
  }
  placeAsteroids(0);

  // ---------------------------------------------------------------- a few grassy rocks floating nearby
  const floaters = [];
  const grassMat = new THREE.MeshStandardMaterial({ color: '#9fd46c', roughness: 1 });
  for (const [deg, r, y, size] of [[-20, RIM + 60, 34, 16], [115, RIM + 75, 18, 22], [205, RIM + 55, 48, 12], [295, RIM + 85, 6, 18]]) {
    const a = deg * Math.PI / 180, g = new THREE.Group();
    const bottom = new THREE.Mesh(new THREE.ConeGeometry(size, size * 1.6, 9, 3), slabMat); bottom.rotation.x = Math.PI; bottom.position.y = -size * 0.8; g.add(bottom);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(size * 1.02, size, 1.2, 9), grassMat); top.position.y = 0.4; g.add(top);
    if (spawn) for (let k = 0; k < Math.round(size / 5); k++) { const tr = spawn(k % 2 ? 'tree_small' : 'tree_large'); const ta = rand() * 6.28, tr2 = rand() * size * 0.6; tr.position.set(Math.cos(ta) * tr2, 1, Math.sin(ta) * tr2); tr.scale.setScalar(1.2 + rand()); g.add(tr); }
    // a thin stream falling off one side
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(3, 60), fallMat); fall.position.set(size * 0.98, -30, 0); fall.rotation.y = Math.PI / 2; g.add(fall);
    g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = rand() * 6; root.add(g);
    floaters.push({ g, y, ph: rand() * 6 });
  }

  // ---------------------------------------------------------------- clouds hugging the rim
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
  const cloudGeo = new THREE.IcosahedronGeometry(1, 0);
  const CL = 70, clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, CL);
  for (let i = 0; i < CL; i++) {
    const a = (i / CL) * Math.PI * 2 + rand() * 0.08, r = RIM + 4 + rand() * 26, s = 6 + rand() * 9;
    m4.compose(v.set(Math.cos(a) * r, -6 - rand() * 26, Math.sin(a) * r), q.setFromEuler(e.set(rand(), rand() * 6, rand())), sc.set(s * 1.6, s * 0.7, s));
    clouds.setMatrixAt(i, m4);
  }
  root.add(clouds);

  root.traverse(o => { if (o !== asteroids && !floaters.some(f => f.g === o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  for (const f of floaters) f.g.matrixAutoUpdate = true;

  let astT = 0;
  function update(dt, t, camera) {
    sky.position.copy(camera.position);
    sky.scale.setScalar(camera.far * 0.9);
    skyMat.uniforms.uTime.value = t; fallMat.uniforms.uTime.value = t;
    astT += dt; if (astT > 0.05) { astT = 0; placeAsteroids(t); }
    for (const f of floaters) f.g.position.y = f.y + Math.sin(t * 0.25 + f.ph) * 2.2;
  }
  // k: 0 day .. 1 night; dusk 0..1; horizon: the fog colour
  function setTone(k, dusk, horizon) {
    skyMat.uniforms.uNight.value = k; skyMat.uniforms.uDusk.value = dusk; skyMat.uniforms.uHorizon.value.copy(horizon);
    fallMat.uniforms.uNight.value = k;
  }
  return { update, setTone, sunDir, root, sky };
}
