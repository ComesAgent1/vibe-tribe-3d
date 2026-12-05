// Bakes static GLB models into one merged geometry per material, then draws every copy of a
// model with a single InstancedMesh. Keeps a whole city at a few hundred draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KEEP = ['position', 'normal', 'uv'];

export function createInstancer(scene, cache) {
  const baked = new Map();
  const batches = new Map();   // key -> { parts, mats, matrices }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  function bake(id) {
    if (baked.has(id)) return baked.get(id);
    const root = cache[id].scene;
    root.updateMatrixWorld(true);
    const groups = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      g = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.morphAttributes = {};
      const k = o.material.uuid;
      if (!groups.has(k)) groups.set(k, { mat: o.material, geos: [] });
      groups.get(k).geos.push(g);
    });
    const parts = [...groups.values()].map(({ mat, geos }) => ({ mat, geo: geos.length > 1 ? mergeGeometries(geos) : geos[0] }));
    baked.set(id, parts);
    return parts;
  }

  // tint: optional colour multiplied into the material (turns Kenney's grey facades pastel)
  function add(id, x, y, z, rotDeg = 0, scale = 1, tint = null) {
    const key = id + '|' + (tint || '');
    if (!batches.has(key)) batches.set(key, { id, tint, matrices: [] });
    q.setFromAxisAngle(up, THREE.MathUtils.degToRad(rotDeg));
    batches.get(key).matrices.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(scale, scale, scale)));
  }

  // Instances are split into CHUNK-sized squares: each chunk is its own InstancedMesh with a
  // tight bounding sphere, so whatever is behind the camera is frustum-culled.
  const CHUNK = 60, pos = new THREE.Vector3();
  function flush({ shadows = true } = {}) {
    for (const { id, tint, matrices } of batches.values()) {
      const chunks = new Map();
      for (const m of matrices) { pos.setFromMatrixPosition(m); const k = Math.floor(pos.x / CHUNK) + ',' + Math.floor(pos.z / CHUNK); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(m); }
      for (const { mat, geo } of bake(id)) {
        let material = mat;
        if (tint) { material = mat.clone(); material.color = new THREE.Color(tint); }
        for (const list of chunks.values()) {
          const im = new THREE.InstancedMesh(geo, material, list.length);
          list.forEach((m, i) => im.setMatrixAt(i, m));
          im.castShadow = shadows; im.receiveShadow = true;
          im.computeBoundingSphere();
          scene.add(im);
        }
      }
    }
    batches.clear();
  }
  return { add, flush };
}
