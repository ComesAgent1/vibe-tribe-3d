// Fireworks over the arch when the community reaches a goal: rockets climb with a spark trail,
// burst into a sphere of coloured sparks that fall and fade, with a boom for each.
import * as THREE from 'three';

const COLORS = ['#ff4fa3', '#4ff0ff', '#F2C06B', '#8a6cf0', '#5fe08a', '#ff7a45', '#ffffff'];

export function createFireworks({ scene, sfx }) {
  const live = [];   // { pts, vel, t, life, kind }
  const dot = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(cv); return t;
  })();
  function points(n, color, size) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    p.frustumCulled = false; scene.add(p); return p;
  }
  function rocket(from, height, color) {
    const p = points(1, color, 1.2); p.geometry.attributes.position.setXYZ(0, from.x, from.y, from.z);
    live.push({ kind: 'rocket', pts: p, pos: from.clone(), vy: 26, top: from.y + height, color, t: 0 });
    sfx?.whoosh?.();
  }
  function burst(at, color) {
    const n = 140, p = points(n, color, 0.9), vel = [];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 9 + Math.random() * 4;
      vel.push(new THREE.Vector3(r * Math.cos(a) * sp, u * sp, r * Math.sin(a) * sp));
      p.geometry.attributes.position.setXYZ(i, at.x, at.y, at.z);
    }
    live.push({ kind: 'burst', pts: p, vel, t: 0, life: 2.4 });
    sfx?.boom?.();
  }
  // a show: n rockets over a point, a little apart in time and space
  function show(center, n = 10) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      const from = center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14));
      rocket(from, 26 + Math.random() * 14, COLORS[i % COLORS.length]);
    }, i * 520 + Math.random() * 200);
  }
  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i]; f.t += dt;
      if (f.kind === 'rocket') {
        f.pos.y += f.vy * dt; f.pos.x += Math.sin(f.t * 9) * 0.02;
        f.pts.geometry.attributes.position.setXYZ(0, f.pos.x, f.pos.y, f.pos.z); f.pts.geometry.attributes.position.needsUpdate = true;
        if (f.pos.y >= f.top) { scene.remove(f.pts); live.splice(i, 1); burst(f.pos.clone(), f.color); }
      } else {
        const a = f.pts.geometry.attributes.position;
        for (let k = 0; k < f.vel.length; k++) {
          const v = f.vel[k]; v.y -= 6 * dt; v.multiplyScalar(1 - 1.4 * dt);
          a.setXYZ(k, a.getX(k) + v.x * dt, a.getY(k) + v.y * dt, a.getZ(k) + v.z * dt);
        }
        a.needsUpdate = true; f.pts.material.opacity = Math.max(0, 1 - f.t / f.life);
        if (f.t >= f.life) { scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); live.splice(i, 1); }
      }
    }
  }
  return { show, update, active: () => live.length };
}
