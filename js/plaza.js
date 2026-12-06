// Tribe Center: the heart of the archipelago. The gold arch on a stepped dais with a compass
// mosaic, a ring of flags (one per island, so it grows with the town), a directory post whose
// arrows point at every island, a live board, an "open your island" booth, the fountain, a
// café, an arcade corner, flower beds, string lights and paved paths out to every bridge.
import * as THREE from 'three';
import { buildFountain } from './fountain.js';

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

export function buildPlaza(ctx) {
  const { scene, spawn, addBox, boxFrom, tag, PC, L, actions } = ctx;
  const root = new THREE.Group(); root.position.set(PC.x, L, PC.z); scene.add(root);
  const stat = new THREE.Group(); root.add(stat);          // static: frozen after building
  const live = new THREE.Group(); root.add(live);          // flags, directory, paths: rebuilt as the town grows
  root.updateMatrixWorld(true);                            // collision boxes below need world positions
  const at = (x, z) => new THREE.Vector3(PC.x + x, L, PC.z + z);
  const add = (o, parent = stat) => { parent.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  const model = (id, x, z, rot = 0, y = 0, s = 1, parent) => { const o = spawn(id); o.position.set(x, y, z); o.rotation.y = THREE.MathUtils.degToRad(rot); o.scale.setScalar(s); return add(o, parent); };
  const solid = (o, shrink = 1) => { o.updateMatrixWorld(true); boxFrom(o, shrink); };
  const stone = new THREE.MeshStandardMaterial({ color: '#e3d6bd', roughness: 0.9 });
  const stone2 = new THREE.MeshStandardMaterial({ color: '#cdbb98', roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c06b', emissive: '#f2c06b', emissiveIntensity: 0.15, roughness: 0.4, metalness: 0.3 });

  // ---- ground: paved disc, promenade ring, a gold inlay circle
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(18.2, 18.2, 0.05, 64), stone); disc.position.y = 0.025; disc.receiveShadow = true; stat.add(disc);
  const prom = new THREE.Mesh(new THREE.RingGeometry(18.6, 22.6, 96).rotateX(-Math.PI / 2), stone2); prom.position.y = 0.02; prom.receiveShadow = true; stat.add(prom);
  const inlay = new THREE.Mesh(new THREE.RingGeometry(11.2, 11.6, 96).rotateX(-Math.PI / 2), gold); inlay.position.y = 0.056; stat.add(inlay);
  const inlay2 = new THREE.Mesh(new THREE.RingGeometry(17.6, 17.85, 96).rotateX(-Math.PI / 2), gold); inlay2.position.y = 0.056; stat.add(inlay2);

  // ---- the dais: three square steps, compass mosaic on top, the arch
  const steps = [[10, 0.18], [8.4, 0.36], [6.8, 0.54]];
  for (const [s, h] of steps) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, h, s), stone); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; stat.add(m);
    addBox({ minX: PC.x - s / 2, maxX: PC.x + s / 2, minZ: PC.z - s / 2, maxZ: PC.z + s / 2, bottom: 0, top: L + h });
  }
  const compass = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#e9dcc2'; x.fillRect(0, 0, w, w);
    x.translate(w / 2, w / 2);
    x.strokeStyle = '#b8964f'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 230, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 160, 0, 7); x.stroke();
    for (let k = 0; k < 8; k++) {
      x.rotate(Math.PI / 4); x.fillStyle = k % 2 ? '#d7b46a' : '#f2c06b';
      x.beginPath(); x.moveTo(0, -(k % 2 ? 150 : 225)); x.lineTo(24, 0); x.lineTo(-24, 0); x.closePath(); x.fill();
    }
    x.fillStyle = '#10151D'; x.font = '700 44px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [['N', 0, -196], ['S', 0, 196], ['E', 196, 0], ['W', -196, 0]].forEach(([t, a, b]) => x.fillText(t, a, b));
  });
  const mosaic = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: compass, roughness: 0.8 }));
  mosaic.position.y = 0.545; stat.add(mosaic);
  const arch = buildArch(); arch.group.position.y = 0.54; stat.add(arch.group);
  for (const sx of [-1, 1]) addBox({ minX: PC.x + sx * 3.45 - 0.9, maxX: PC.x + sx * 3.45 + 0.9, minZ: PC.z - 0.95, maxZ: PC.z + 0.95, bottom: 0, top: L + 9 });
  const fx = new THREE.Group(); fx.position.y = 0.54; root.add(fx);   // portal + fireflies stay live (not frozen)
  fx.add(arch.portal, arch.fireflies);
  const archTag = tag('Tribe Center', 'tag room'); archTag.position.set(0, 10.4, 0); root.add(archTag);
  actions.push({ pos: at(0, 4.2), radius: 3, label: 'Read the arch', action: 'welcome' });

  // ---- the arch: stone pillars with gold trim, a semicircle of alternating voussoirs, a keystone
  // with the tribe emblem, banners, lanterns, and a shimmering portal with fireflies inside
  function buildArch() {
    const g = new THREE.Group();
    const cream = new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.8 });
    const shadowStone = new THREE.MeshStandardMaterial({ color: '#d9c8a4', roughness: 0.85 });
    const IN = 2.8, OUT = 4.15, DEPTH = 1.5, PH = 4.4, PX = IN + (OUT - IN) / 2;
    const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    for (const sx of [-1, 1]) {
      part(new THREE.BoxGeometry(1.9, 0.55, 2.0), gold, sx * PX, 0.275, 0);                // base
      part(new THREE.BoxGeometry(1.35, PH - 0.95, 1.45), cream, sx * PX, 0.55 + (PH - 0.95) / 2, 0);
      for (let k = 0; k < 3; k++) part(new THREE.BoxGeometry(1.42, 0.06, 1.52), shadowStone, sx * PX, 1.3 + k * 1, 0);   // carved bands
      part(new THREE.BoxGeometry(1.75, 0.4, 1.85), gold, sx * PX, PH - 0.2, 0);             // capital
      // hanging banner on the plaza side of each pillar
      const bannerTex = canvasTex(64, 256, (x, w, h) => { x.fillStyle = sx < 0 ? '#2f9c95' : '#e8473f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c06b'; x.fillRect(0, 0, w, 10); x.beginPath(); x.moveTo(0, h - 30); x.lineTo(w / 2, h); x.lineTo(w, h - 30); x.lineTo(w, h); x.lineTo(0, h); x.globalCompositeOperation = 'destination-out'; x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#f2c06b'; x.beginPath(); x.moveTo(w / 2, 60); x.lineTo(w / 2 + 14, 84); x.lineTo(w / 2, 108); x.lineTo(w / 2 - 14, 84); x.fill(); });
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.6), new THREE.MeshStandardMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide }));
      banner.position.set(sx * PX, PH - 1.75, 0.78); g.add(banner);
      // lantern at the foot
      part(new THREE.BoxGeometry(0.42, 0.55, 0.42), new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffcf6b', emissiveIntensity: 0.9 }), sx * (PX + 1.25), 0.3, 1.0).userData.light = { color: '#ffcf6b', power: 10, range: 7 };
      part(new THREE.BoxGeometry(0.55, 0.1, 0.55), gold, sx * (PX + 1.25), 0.62, 1.0);
    }
    // voussoirs: wedges round the semicircle, alternating stone and gold
    const N = 13;
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * i / N + 0.012, a1 = Math.PI * (i + 1) / N - 0.012, key = i === (N - 1) / 2;
      const sh = new THREE.Shape();
      const o = key ? OUT + 0.55 : OUT;
      sh.moveTo(Math.cos(a0) * IN, Math.sin(a0) * IN);
      sh.lineTo(Math.cos(a0) * o, Math.sin(a0) * o);
      sh.lineTo(Math.cos(a1) * o, Math.sin(a1) * o);
      sh.lineTo(Math.cos(a1) * IN, Math.sin(a1) * IN);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: key ? DEPTH + 0.3 : DEPTH, bevelEnabled: false }).translate(0, PH, -(key ? DEPTH + 0.3 : DEPTH) / 2);
      part(geo, key || i % 2 ? gold : cream, 0, 0, 0);
    }
    // the emblem on the keystone (three tiles, as on the brief's cover), front and back
    const emblem = canvasTex(256, 256, (x, w) => {
      x.fillStyle = '#10151D'; x.beginPath(); x.arc(w / 2, w / 2, 120, 0, 7); x.fill();
      x.strokeStyle = '#f2c06b'; x.lineWidth = 8; x.beginPath(); x.arc(w / 2, w / 2, 112, 0, 7); x.stroke();
      const tile = (cx, cy) => { x.beginPath(); x.moveTo(cx, cy - 26); x.lineTo(cx + 46, cy); x.lineTo(cx, cy + 26); x.lineTo(cx - 46, cy); x.closePath(); x.fill(); x.stroke(); };
      x.fillStyle = '#f4f1e9'; x.strokeStyle = '#10151D'; x.lineWidth = 5;
      tile(w / 2, 100); tile(w / 2 - 46, 128); tile(w / 2 + 46, 128);
    });
    for (const s of [1, -1]) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ map: emblem }));
      disc.position.set(0, PH + OUT + 0.05, s * ((DEPTH + 0.3) / 2 + 0.02)); if (s < 0) disc.rotation.y = Math.PI; g.add(disc);
    }
    // little finials on top
    for (const x of [-2.2, 2.2]) part(new THREE.ConeGeometry(0.22, 0.7, 8), gold, x, PH + 3.75 - Math.abs(x) * 0.12, 0);

    // portal: an arched curtain of light that drifts between teal and gold
    const shape = new THREE.Shape(); shape.moveTo(-IN, 0); shape.lineTo(-IN, PH); shape.absarc(0, PH, IN, Math.PI, 0, true); shape.lineTo(IN, 0); shape.lineTo(-IN, 0);
    const portalMat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float time; varying vec2 vP;
        void main(){
          float w = sin(vP.y * 1.6 - time * 1.4 + sin(vP.x * 2.0 + time) * 0.8) * 0.5 + 0.5;
          float edge = smoothstep(0.0, 0.9, 2.8 - length(vec2(vP.x, max(vP.y - 4.4, 0.0)))) * smoothstep(0.0, 0.6, vP.y);
          vec3 c = mix(vec3(0.45, 0.78, 0.74), vec3(0.95, 0.75, 0.42), w);
          gl_FragColor = vec4(c, (0.10 + 0.16 * w) * edge);
        }`,
    });
    const portal = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), portalMat);
    // fireflies drifting up through the portal
    const NF = 36, fPos = new Float32Array(NF * 3), seeds = [];
    for (let i = 0; i < NF; i++) seeds.push([(Math.random() - 0.5) * 5, Math.random() * 7, (Math.random() - 0.5) * 1.2, 0.4 + Math.random() * 0.6]);
    const fGeo = new THREE.BufferGeometry(); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    const fireflies = new THREE.Points(fGeo, new THREE.PointsMaterial({ color: '#ffe3a0', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
    fireflies.frustumCulled = false;
    function tick(t) {
      portalMat.uniforms.time.value = t;
      for (let i = 0; i < NF; i++) {
        const [x, y0, z, sp] = seeds[i], y = (y0 + t * sp) % 7.2;
        fPos[i * 3] = x + Math.sin(t * 1.3 + i) * 0.25; fPos[i * 3 + 1] = y; fPos[i * 3 + 2] = z;
      }
      fGeo.attributes.position.needsUpdate = true;
    }
    return { group: g, portal, fireflies, tick };
  }

  // ---- fountain (south): see fountain.js; toss a wishing coin with E
  const FZ = 11, fountain = buildFountain({ stone, stone2, gold });
  fountain.group.position.set(0, 0, FZ); add(fountain.group);
  for (const [hx, hz] of fountain.colliders) addBox({ minX: PC.x - hx, maxX: PC.x + hx, minZ: PC.z + FZ - hz, maxZ: PC.z + FZ + hz, bottom: 0, top: L + 0.9 });
  actions.push({ pos: at(0, FZ), ring: 3.1, radius: 1.6, label: 'Toss a coin and make a wish', action: 'wish' });

  // ---- live board (west), facing the arch
  const boardCv = document.createElement('canvas'); boardCv.width = 512; boardCv.height = 320;
  const boardTex = new THREE.CanvasTexture(boardCv); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = 4;
  const board = new THREE.Group(); board.position.set(-12.5, 0, 0); board.rotation.y = Math.PI / 2; stat.add(board);
  for (const x of [-1.9, 1.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), new THREE.MeshStandardMaterial({ color: '#6d4c41' })); p.position.set(x, 1.6, 0); board.add(p); }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.6, 0.12), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? new THREE.MeshBasicMaterial({ map: boardTex }) : new THREE.MeshStandardMaterial({ color: '#4a3528' })));
  panel.position.set(0, 2.1, 0); board.add(panel); add(board);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 0.8), new THREE.MeshStandardMaterial({ color: '#c8553d' })); roof.position.set(0, 3.5, 0.1); roof.rotation.x = -0.25; board.add(roof);
  addBox({ minX: PC.x - 12.8, maxX: PC.x - 12.2, minZ: PC.z - 2.1, maxZ: PC.z + 2.1, bottom: 0, top: L + 3.4 });
  actions.push({ pos: at(-10.6, 0), radius: 3, label: 'Live board · search the islands', action: 'search' });
  function drawBoard(s) {
    const x = boardCv.getContext('2d'), w = 512, h = 320;
    x.fillStyle = '#1d2b24'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#f4f1e9'; x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = '#f2c06b'; x.font = '700 34px "Patrick Hand", system-ui'; x.fillText('TRIBE CENTER · TODAY', 28, 56);
    x.fillStyle = '#f4f1e9'; x.font = '600 30px "Patrick Hand", system-ui';
    x.fillText(`${s.islands ?? 0} islands  ·  ${s.online ?? 1} online  ·  ${s.open ?? 0} open spots`, 28, 106);
    x.font = '26px "Patrick Hand", system-ui'; x.fillStyle = '#cfe8d6';
    x.fillText('Newest: ' + (s.newest || '-'), 28, 156, w - 56);
    const lines = (s.latest || ['Walk over a bridge and say hello.']).slice(0, s.goal ? 2 : 3);
    lines.forEach((l, i) => x.fillText('• ' + l, 28, 204 + i * 36, w - 56));
    if (s.goal) {   // community goal: a progress bar along the bottom
      const g = s.goal, pct = Math.min(1, g.raised / g.target);
      x.fillStyle = '#f2c06b'; x.font = '24px "Patrick Hand", system-ui'; x.fillText(`Goal: ${g.name}  ${g.raised}/${g.target}`, 28, 270, w - 56);
      x.fillStyle = '#2e4238'; x.fillRect(28, 282, w - 56, 14); x.fillStyle = '#72C6BD'; x.fillRect(28, 282, (w - 56) * pct, 14);
    }
    boardTex.needsUpdate = true;
  }
  drawBoard({});

  // ---- "open your island" booth (east)
  model('market_stall', 12.6, 0, -90, 0, 1.1);
  const boothSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = '#f2c06b'; x.fillRect(0, 0, w, h); x.fillStyle = '#10151D'; x.font = '700 54px "Patrick Hand", system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Open your island →', w / 2, h / 2 + 4);
  }) }));
  boothSign.position.set(11.2, 2.4, 0); boothSign.rotation.y = -Math.PI / 2; stat.add(boothSign);
  addBox({ minX: PC.x + 11.6, maxX: PC.x + 13.6, minZ: PC.z - 1.4, maxZ: PC.z + 1.4, bottom: 0, top: L + 2 });
  actions.push({ pos: at(10.6, 0), radius: 3, label: 'Open your own island', action: 'join' });

  // ---- café (south-west) and arcade corner (north-east)
  for (const [x, z] of [[-9, 7.5], [-11, 10], [-7, 10.5]]) {
    model('f_tableRound', x, z, 0, 0, 0.8);
    model('f_chair', x, z + 0.9, 180, 0, 0.9); model('f_chair', x, z - 0.9, 0, 0, 0.9);
    addBox({ minX: PC.x + x - 0.6, maxX: PC.x + x + 0.6, minZ: PC.z + z - 0.6, maxZ: PC.z + z + 0.6, bottom: 0, top: L + 0.8 });
  }
  // these models face +Z: turn each one so its front (screen, buttons, wheel) looks at the arch
  const facing = (id, x, z) => solid(model(id, x, z, THREE.MathUtils.radToDeg(Math.atan2(-x, -z))));
  facing('vending_machine', -14.6, 3.6);
  facing('arcade_machine', 9.5, -9.5);
  facing('prize_wheel', 11.5, -7.2);
  facing('vending_machine', 7.2, -11.5);

  // ---- benches round the inner ring, flower beds, trees in planters
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + Math.PI / 8, r = 14.2;
    if (Math.abs(Math.cos(a)) > 0.9) continue;   // keep east/west (board, booth) clear
    solid(model('bench', Math.cos(a) * r, Math.sin(a) * r, -THREE.MathUtils.radToDeg(a) - 90, 0, 1));
  }
  const flowerMats = ['#e8473f', '#f2c06b', '#8a6cf0', '#f29bb8', '#ffffff'].map(c => new THREE.MeshStandardMaterial({ color: c }));
  const bloom = new THREE.SphereGeometry(0.16, 6, 4), leaf = new THREE.MeshStandardMaterial({ color: '#5f9f4e' });
  for (const [cx, cz] of [[-7.5, -11.5], [7.5, 11.5], [-12.5, -6], [12.5, 6], [-4.5, 15.4], [4.5, -15.4]]) {
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.3, 16), leaf); bed.position.set(cx, 0.15, cz); stat.add(bed);
    for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.25 + (i % 5) * 0.25, f = new THREE.Mesh(bloom, flowerMats[i % flowerMats.length]); f.position.set(cx + Math.cos(a) * r, 0.38, cz + Math.sin(a) * r); stat.add(f); }
  }
  for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { model('planter', x, z, 0, 0, 2.2); solid(model('tree_large', x, z, (x * z) % 360, 0.2), 0.3); }

  // ---- lamps on the inner ring with string lights between them
  const lamps = [];
  // off-axis so the north/south/east/west walkways stay clear
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, r = 16.4, x = Math.cos(a) * r, z = Math.sin(a) * r; solid(model('streetlight', x, z, -THREE.MathUtils.radToDeg(a) + 90), 0.3); lamps.push([x, z]); }
  const bulbs = [];
  for (let k = 0; k < 8; k++) {
    const [ax, az] = lamps[k], [bx, bz] = lamps[(k + 1) % 8];
    for (let i = 1; i < 10; i++) { const t = i / 10; bulbs.push([ax + (bx - ax) * t, 3.4 - Math.sin(Math.PI * t) * 0.9, az + (bz - az) * t]); }
  }
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffcf6b', emissiveIntensity: 0.9 });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), bulbMat, bulbs.length), m4 = new THREE.Matrix4();
  bulbs.forEach(([x, y, z], i) => bulbMesh.setMatrixAt(i, m4.makeTranslation(x, y, z))); stat.add(bulbMesh);
  // the middle of each run of string lights glows onto the paving
  for (let k = 0; k < 8; k++) { const [x, y, z] = bulbs[k * 9 + 4], o = new THREE.Object3D(); o.position.set(x, y - 0.2, z); o.userData.light = { color: '#ffcf6b', power: 16, range: 10 }; stat.add(o); }
  const wire = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bulbs.flatMap((b, i) => i % 9 === 8 ? [] : [new THREE.Vector3(...b), new THREE.Vector3(...bulbs[i + 1])])), new THREE.LineBasicMaterial({ color: '#3a3228' }));
  stat.add(wire);

  // ---- things that change with the town: flags, directory arrows, bridge paths
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#d9d4c7', metalness: 0.4, roughness: 0.4 });
  const flags = [];
  const pathMat = new THREE.MeshStandardMaterial({ color: '#d6c29b', roughness: 0.95 });
  // rooms: [{ id, name, color, center: Vector3 }], landings: [Vector3] where plaza bridges arrive
  function setRooms(rooms, landings) {
    live.traverse(o => o.element?.remove()); live.clear(); flags.length = 0;
    // flags: one per island, gold one for the Tribe first
    const list = [{ name: 'Tribe', color: '#f2c06b' }, ...rooms];
    list.forEach((r, i) => {
      const a = i / list.length * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 7.6, z = Math.sin(a) * 7.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 6), flagPoleMat); pole.position.set(x, 2.6, z); pole.castShadow = true; live.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8, 6, 1).translate(0.65, 0, 0), new THREE.MeshStandardMaterial({ color: r.color, side: THREE.DoubleSide }));
      fl.position.set(x, 4.7, z); fl.rotation.y = -a; fl.castShadow = true; live.add(fl); flags.push(fl);
    });
    // directory post (north) with an arrow per island
    const post = new THREE.Group(); post.position.set(0, 0, -12); live.add(post);
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5230' });
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8), wood); pm.position.y = 2.3; pm.castShadow = true; post.add(pm);
    const shown = rooms.slice(0, 10);
    shown.forEach((r, i) => {
      const dir = r.center.clone().sub(at(0, -12)), yaw = Math.atan2(-dir.z, dir.x);
      const tex = canvasTex(256, 48, (x, w, h) => {
        x.fillStyle = '#e8d3ac'; x.fillRect(0, 0, w, h); x.fillStyle = r.color; x.fillRect(0, 0, 14, h);
        x.fillStyle = '#2b2633'; x.font = '700 30px "Patrick Hand", system-ui'; x.textBaseline = 'middle'; x.fillText(r.name, 22, h / 2 + 2, w - 54);
        x.beginPath(); x.moveTo(w - 26, 8); x.lineTo(w - 6, h / 2); x.lineTo(w - 26, h - 8); x.fill();
      });
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.06).translate(1.12, 0, 0),
        [wood, wood, wood, wood, new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex })]);
      plank.position.y = 4.2 - i * 0.4; plank.rotation.y = yaw; plank.castShadow = true; post.add(plank);
    });
    // paths from the promenade out to every bridge that lands on the plaza
    for (const p of landings) {
      const d = p.clone().sub(PC).setY(0), len = d.length(), a = Math.atan2(d.x, d.z);
      const path = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, len - 18.4), pathMat);
      const mid = PC.clone().add(d.clone().normalize().multiplyScalar((len + 18.4) / 2));
      path.position.set(mid.x - PC.x, 0.03, mid.z - PC.z); path.rotation.y = a; path.receiveShadow = true; live.add(path);
    }
    live.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    for (const f of flags) f.matrixAutoUpdate = true;
  }
  addBox({ minX: PC.x - 0.3, maxX: PC.x + 0.3, minZ: PC.z - 12.3, maxZ: PC.z - 11.7, bottom: 0, top: L + 4.6 });
  actions.push({ pos: at(0, -10.4), radius: 3, label: 'Directory · take the guided tour', action: 'tour' });

  stat.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  for (const o of fountain.animated) o.matrixAutoUpdate = true;

  function update(t) {
    arch.tick(t);
    fountain.update(t);
    for (let i = 0; i < flags.length; i++) flags[i].rotation.z = Math.sin(t * 2.2 + i) * 0.08;
  }
  // world position -> coin thrown into the fountain
  const wish = (worldPos) => fountain.toss(worldPos.clone().sub(root.position).sub(fountain.group.position));
  return { root, update, setRooms, drawBoard, wish, ground: [disc, prom, mosaic], bulbMat };
}
