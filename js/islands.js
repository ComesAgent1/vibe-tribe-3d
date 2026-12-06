// The archipelago: Tribe Center sits on a big island in the middle of a river, every project
// is its own island, and wooden bridges join each island to the neighbour it grew from.
// Also owns the water, the far shore and the "where is there land" queries used by walking,
// driving and sailing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cellCenter, PLAZA_CENTER } from './grid.js';
import { BANK, RIM } from './space.js';

export const LAND = 0.6, BEACH = 0.35;
export const ISLAND_R = 12.5, PLAZA_R = 26, SHORE = 260, BRIDGE_W = 4;

export function createIslands(ctx) {
  const { scene, tag, addBox, removeBox } = ctx;
  const islands = new Map();        // id -> { x, z, r, group, foam }
  const lands = new Map();          // id -> rectangular islands { x, z, w, d, cos, sin, group }
  let bridges = [];                 // { minX, maxX, minZ, maxZ, boxes, mesh }
  const PC = PLAZA_CENTER;

  // ---------------------------------------------------------------- water + far shore
  const ripple = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#5bbcd1'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2.2; x.lineCap = 'round';
    for (let i = 0; i < 22; i++) {   // little hand-drawn wave strokes
      const cx = Math.random() * 256, cy = Math.random() * 256, w = 10 + Math.random() * 16;
      x.beginPath(); x.moveTo(cx - w, cy); x.quadraticCurveTo(cx - w / 2, cy - 5, cx, cy); x.quadraticCurveTo(cx + w / 2, cy + 5, cx + w, cy); x.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(57, 57); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();
  // the water stops at the rim of the floating disc (js/space.js), where it pours off into space
  const water = new THREE.Mesh(new THREE.CircleGeometry(RIM + 1.5, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ripple, roughness: 0.6 }));
  water.position.set(PC.x, 0, PC.z); water.receiveShadow = true; scene.add(water);
  const shore = new THREE.Mesh(new THREE.RingGeometry(SHORE, BANK - 1, 128, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8ccf6c' }));
  shore.position.set(PC.x, LAND, PC.z); shore.receiveShadow = true; scene.add(shore);
  const sand = new THREE.Mesh(new THREE.RingGeometry(SHORE - 4, SHORE + 0.5, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#efd9a3' }));
  sand.position.set(PC.x, BEACH, PC.z); scene.add(sand);
  // the far bank ends in a beach on the outer sea
  const outerSand = new THREE.Mesh(new THREE.RingGeometry(BANK - 1.5, BANK + 3, 128, 1).rotateX(-Math.PI / 2), sand.material); outerSand.position.set(PC.x, BEACH, PC.z); scene.add(outerSand);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(BANK + 3, BANK + 4.5, 1.4, 128, 1, true), sand.material); skirt.position.set(PC.x, BEACH - 0.7, PC.z); scene.add(skirt);
  const bankEdge = new THREE.Mesh(new THREE.CylinderGeometry(BANK - 1, BANK - 1, LAND - BEACH, 128, 1, true), shore.material); bankEdge.position.set(PC.x, (LAND + BEACH) / 2, PC.z); scene.add(bankEdge);

  // ---------------------------------------------------------------- one island
  const sandMat = new THREE.MeshStandardMaterial({ color: '#efd9a3', roughness: 1 });
  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
  function blob(geo, seed, amt) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
      const k = 1 + amt * (Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 5 + seed * 2.1) * 0.3 + Math.sin(a * 8 + seed * 0.7) * 0.2);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    geo.computeVertexNormals(); return geo;
  }
  const rockMat = new THREE.MeshStandardMaterial({ color: '#a8957c', roughness: 1, flatShading: true });
  function addIsland(id, x, z, r, grass = '#9fd46c', base = 0) {
    removeIsland(id);
    const seed = [...id].reduce((h, c) => h + c.charCodeAt(0), 0) % 17;
    const g = new THREE.Group(); g.position.set(x, base, z);
    const top = new THREE.Mesh(blob(new THREE.CylinderGeometry(r, r * 1.03, LAND - BEACH + 0.1, 40, 1), seed, 0.035), new THREE.MeshStandardMaterial({ color: grass, roughness: 1 }));
    top.position.y = BEACH + (LAND - BEACH + 0.1) / 2 - 0.1; top.receiveShadow = true;
    const beach = new THREE.Mesh(blob(new THREE.CylinderGeometry(r + 1.5, r + 2.1, BEACH + 0.8, 40, 1), seed + 3, 0.045), sandMat);
    beach.position.y = (BEACH + 0.8) / 2 - 0.8; beach.receiveShadow = true;
    const foam = new THREE.Mesh(blob(new THREE.RingGeometry(r + 2.0, r + 3.0, 48, 1).rotateX(-Math.PI / 2), seed + 5, 0.045), foamMat);
    foam.position.y = 0.03 - base;
    g.add(top, beach, foam);
    if (base > 0) {   // a rocky plateau from the water up to the island, so it sits above its neighbours
      const cliff = new THREE.Mesh(blob(new THREE.CylinderGeometry(r * 1.01, r + 2.4, base + 0.9, 28, 3), seed + 7, 0.06), rockMat);
      cliff.position.y = -(base + 0.9) / 2 + 0.35; cliff.castShadow = cliff.receiveShadow = true; g.add(cliff);
      beach.position.y -= base; beach.scale.set(1.12, 1, 1.12);   // the sandy foot stays at water level
    }
    scene.add(g);
    g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });   // islands never move
    top.userData.ground = beach.userData.ground = true;
    islands.set(id, { x, z, r, base, group: g, foam, ground: [top, beach] });
    return g;
  }
  // a rectangular island with rounded corners (the airport): grass top, sand beach, foam, axis-aligned to yaw
  function roundRect(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function addLand(id, x, z, w, d, yaw, grass = '#9fd46c') {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw;
    const slab = (shape, h, mat) => { const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 6 }); geo.rotateX(-Math.PI / 2); return new THREE.Mesh(geo, mat); };
    const top = slab(roundRect(w, d, 6), LAND - BEACH + 0.1, new THREE.MeshStandardMaterial({ color: grass, roughness: 1 })); top.position.y = BEACH - 0.1;
    const beach = slab(roundRect(w + 3.2, d + 3.2, 7.5), BEACH + 0.8, sandMat); beach.position.y = -0.8;
    const foamShape = roundRect(w + 6, d + 6, 9); foamShape.holes.push(roundRect(w + 4, d + 4, 8.5));
    const foam = new THREE.Mesh(new THREE.ShapeGeometry(foamShape, 6).rotateX(-Math.PI / 2), foamMat); foam.position.y = 0.03;
    top.receiveShadow = beach.receiveShadow = true;
    g.add(top, beach, foam); scene.add(g);
    g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    top.userData.ground = beach.userData.ground = true;
    lands.set(id, { x, z, w, d, cos: Math.cos(yaw), sin: Math.sin(yaw), group: g, ground: [top, beach] });
    return g;
  }
  // (x, z) in a land's own frame
  const landLocal = (l, x, z) => { const dx = x - l.x, dz = z - l.z; return [dx * l.cos - dz * l.sin, dx * l.sin + dz * l.cos]; };
  function removeIsland(id) { const i = islands.get(id); if (!i) return; scene.remove(i.group); islands.delete(id); }

  // ---------------------------------------------------------------- what is under (x, z)
  function landHeight(x, z) {
    const dc = Math.hypot(x - PC.x, z - PC.z);
    if (dc > SHORE - 2) return dc < BANK - 1 ? LAND : dc < BANK + 2.5 ? BEACH : 0;   // the far bank, its outer beach, then the outer sea
    for (const b of bridges) if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return deckAt(b, b.alongX ? x : z);
    let h = 0;
    for (const l of lands.values()) {
      const [lx, lz] = landLocal(l, x, z);
      if (Math.abs(lx) < l.w / 2 - 0.3 && Math.abs(lz) < l.d / 2 - 0.3) return LAND;
      if (Math.abs(lx) < l.w / 2 + 1.4 && Math.abs(lz) < l.d / 2 + 1.4) h = BEACH;
    }
    for (const i of islands.values()) {
      const d = Math.hypot(x - i.x, z - i.z);
      if (d < i.r * 0.96) return LAND + i.base;
      if (!i.base && d < (i.r + 1.5) * 0.96) h = BEACH;   // raised islands have cliffs, not beaches
    }
    return h;
  }
  // open water, clear of beaches (for boats)
  function inWater(x, z) {
    if (Math.hypot(x - PC.x, z - PC.z) > SHORE - 6) return false;
    for (const i of islands.values()) if (Math.hypot(x - i.x, z - i.z) < i.r + 2.6) return false;
    for (const l of lands.values()) { const [lx, lz] = landLocal(l, x, z); if (Math.abs(lx) < l.w / 2 + 2.6 && Math.abs(lz) < l.d / 2 + 2.6) return false; }
    return true;
  }

  // ---------------------------------------------------------------- bridges
  const plankMat = new THREE.MeshStandardMaterial({ color: '#b07a44', roughness: 1 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 1 });
  const group = new THREE.Group(); scene.add(group);
  // a gentle hump: high enough in the middle for the little boats to pass underneath
  const deckAt = (b, a) => { const u = THREE.MathUtils.clamp((a - b.a0) / (b.a1 - b.a0), 0, 1); return b.y0 + (b.y1 - b.y0) * u + b.arch * Math.sin(Math.PI * u); };
  // links: [{ from:{x,z}, to:{x,z} }] axis aligned
  function setBridges(links) {
    for (const b of bridges) for (const bx of b.boxes) removeBox(bx);
    group.clear(); bridges = [];
    for (const { from, to } of links) {
      const alongX = Math.abs(to.x - from.x) > Math.abs(to.z - from.z);
      const len = alongX ? Math.abs(to.x - from.x) : Math.abs(to.z - from.z);
      if (len < 0.5) continue;
      const cx = (from.x + to.x) / 2, cz = (from.z + to.z) / 2;
      // heights at the low (a0) and high (a1) ends of the axis; a ramp when the islands differ in height
      const fy = from.y || LAND, ty = to.y || LAND, fromIsLow = alongX ? from.x < to.x : from.z < to.z;
      const y0 = fromIsLow ? fy : ty, y1 = fromIsLow ? ty : fy;
      const arch = Math.min(1.5, len * 0.1) * (Math.abs(y1 - y0) > 0.5 ? 0.5 : 1);
      const hump = t => (y0 - LAND) + (y1 - y0) * ((t + len / 2) / len) + arch * Math.sin(Math.PI * (t + len / 2) / len);
      const planks = [], rails = [];
      for (let t = -len / 2 + 0.3; t <= len / 2 - 0.2; t += 0.62) {
        const g = new THREE.BoxGeometry(alongX ? 0.52 : BRIDGE_W, 0.14, alongX ? BRIDGE_W : 0.52);
        g.translate(alongX ? t : 0, LAND - 0.07 + hump(t) + Math.sin(t * 7.1) * 0.012, alongX ? 0 : t); planks.push(g);
      }
      for (const s of [-1, 1]) {
        const off = s * (BRIDGE_W / 2 - 0.1), step = len / Math.max(1, Math.ceil(len / 1.2));
        for (let t = -len / 2; t < len / 2 - 0.01; t += step) {   // handrail follows the hump in short pieces
          const ha = hump(t), hb = hump(t + step), seg = Math.hypot(step, hb - ha);
          const r = new THREE.BoxGeometry(alongX ? seg : 0.12, 0.12, alongX ? 0.12 : seg);
          if (alongX) r.rotateZ(Math.atan2(hb - ha, step)); else r.rotateX(-Math.atan2(hb - ha, step));
          r.translate(alongX ? t + step / 2 : off, LAND + 0.95 + (ha + hb) / 2, alongX ? off : t + step / 2); rails.push(r);
        }
        for (let t = -len / 2; t <= len / 2 + 0.01; t += Math.max(1.8, len / Math.ceil(len / 2.2))) {
          const ph = 1.9 + hump(t), post = new THREE.BoxGeometry(0.16, ph, 0.16); post.translate(alongX ? t : off, LAND + 0.95 + hump(t) - ph / 2, alongX ? off : t); rails.push(post);
        }
      }
      const deck = new THREE.Mesh(mergeGeometries(planks), plankMat), rail = new THREE.Mesh(mergeGeometries(rails), railMat);
      deck.position.set(cx, 0, cz); rail.position.set(cx, 0, cz);
      deck.castShadow = rail.castShadow = true; deck.receiveShadow = true; deck.userData.ground = true;
      group.add(deck, rail);
      for (const o of [deck, rail]) { o.updateMatrix(); o.matrixAutoUpdate = false; }
      const hx = alongX ? len / 2 : BRIDGE_W / 2, hz = alongX ? BRIDGE_W / 2 : len / 2;
      const b = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, boxes: [], deck, alongX, arch, y0, y1, a0: (alongX ? cx : cz) - len / 2, a1: (alongX ? cx : cz) + len / 2 };
      // railings keep walkers and cars on the deck (open at both ends)
      const inset = 1.2;
      if (alongX) for (const s of [-1, 1]) b.boxes.push(addBox({ minX: cx - hx + inset, maxX: cx + hx - inset, minZ: cz + s * (BRIDGE_W / 2) - 0.12, maxZ: cz + s * (BRIDGE_W / 2) + 0.12, bottom: 0, top: Math.max(y0, y1) + 3 }));
      else for (const s of [-1, 1]) b.boxes.push(addBox({ minX: cx + s * (BRIDGE_W / 2) - 0.12, maxX: cx + s * (BRIDGE_W / 2) + 0.12, minZ: cz - hz + inset, maxZ: cz + hz - inset, bottom: 0, top: Math.max(y0, y1) + 3 }));
      bridges.push(b);
    }
  }
  // where a straight bridge from island (c, r) heading `dir` meets the plaza island or another island
  // fromY / toY: ground height (absolute) of the island and of the target it connects to
  function bridgeLink(c, r, dir, target, fromY = LAND, toY = LAND) {
    let from, to;
    if (target === 'plaza') {
      // Islands round the plaza would all aim at the same corner of it and their bridges would
      // cross, so each plaza bridge is shifted sideways (up to 6 m) towards the middle of its side.
      const side = Math.abs(dir.x) > 0.5 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      const off = THREE.MathUtils.clamp(PC.clone().sub(c).dot(side), -6, 6);
      const start = c.clone().addScaledVector(side, off);
      from = start.clone().addScaledVector(dir, Math.sqrt(r * r - off * off) - 1.2);
      // solve |start + dir*s - PC| = PLAZA_R - 1.5 for the near intersection
      const o = start.clone().sub(PC), b = o.dot(dir), cc = o.lengthSq() - (PLAZA_R - 1.5) ** 2, disc = b * b - cc;
      const s = disc > 0 ? -b - Math.sqrt(disc) : o.length() - PLAZA_R;
      to = start.clone().addScaledVector(dir, s);
    } else {
      from = c.clone().addScaledVector(dir, r - 1.2);
      to = target.c.clone().addScaledVector(dir, -(target.r - 1.2));
    }
    // keep the deck axis-aligned
    if (Math.abs(dir.x) > 0.5) to.z = from.z; else to.x = from.x;
    from.y = fromY; to.y = toY;
    return { from, to };
  }

  // ---------------------------------------------------------------- open islands (free spots on the edge of the archipelago)
  const openGroup = new THREE.Group(); scene.add(openGroup);
  let openSigns = [];
  const buoyMat = new THREE.MeshStandardMaterial({ color: '#e8473f' }), buoyMat2 = new THREE.MeshStandardMaterial({ color: '#ffffff' });
  const ringMat = new THREE.LineDashedMaterial({ color: '#ffffff', dashSize: 1.2, gapSize: 0.9, transparent: true, opacity: 0.75 });
  function setOpen(cells) {
    openGroup.traverse(o => o.element?.remove()); openGroup.clear(); openSigns = [];
    for (const cell of cells) {
      const c = cellCenter(cell);
      const pts = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; pts.push(new THREE.Vector3(c.x + Math.cos(a) * ISLAND_R, 0.05, c.z + Math.sin(a) * ISLAND_R)); }
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat); ring.computeLineDistances(); openGroup.add(ring);
      const buoy = new THREE.Group(); buoy.position.set(c.x, 0, c.z);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.8, 12), buoyMat), b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.5, 12), buoyMat2), b3 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 12), buoyMat);
      b1.position.y = 0.2; b2.position.y = 0.85; b3.position.y = 1.4; buoy.add(b1, b2, b3);
      const t = tag('Open island · <small>your project here</small>'); t.position.set(0, 2.6, 0); buoy.add(t);
      buoy.userData = { openCell: cell, label: t }; openGroup.add(buoy); openSigns.push(buoy);
    }
  }

  function update(t, p, mapMode) {
    ripple.offset.set((t * 0.004) % 1, (t * 0.0025) % 1);
    for (const b of openSigns) b.userData.label.visible = !mapMode && b.position.distanceTo(p) < 60;
  }
  const groundMeshes = () => [water, ...[...islands.values()].flatMap(i => i.ground), ...bridges.map(b => b.deck)];
  return { addIsland, removeIsland, addLand, landHeight, inWater, setBridges, bridgeLink, setOpen, update, groundMeshes, openSigns: () => openSigns, islands };
}
