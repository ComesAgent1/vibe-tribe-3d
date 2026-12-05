// Drivable cars and boats: walk up to one, press E to get in, drive with WASD / joystick,
// Space to brake, E again to get out. Cars stay on land and bridges, boats on open water.
import * as THREE from 'three';

const MODELS = ['car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi', 'car_police'];
const HALF_W = 0.85, HALF_L = 1.8;   // KayKit cars, front faces +Z

export function createVehicles(ctx) {
  const { scene, spawn, addBox, removeBox, nearBoxes, groundAt } = ctx;
  const cars = [];

  function parkBox(c) {
    const r = c.o.rotation.y, ax = Math.abs(Math.sin(r)), az = Math.abs(Math.cos(r));
    const hx = HALF_W * az + HALF_L * ax, hz = HALF_W * ax + HALF_L * az;
    c.box = addBox({ minX: c.o.position.x - hx, maxX: c.o.position.x + hx, minZ: c.o.position.z - hz, maxZ: c.o.position.z + hz, bottom: 0, top: 1.5, car: c });
  }
  // model: a catalog id, or a ready-made Object3D (boats are built in code); kind: 'car' | 'boat'
  function add(x, z, rotDeg, y = 0, model, kind = 'car') {
    const o = typeof model === 'object' ? model : spawn(model || MODELS[cars.length % MODELS.length]);
    o.position.set(x, y, z); o.rotation.y = THREE.MathUtils.degToRad(rotDeg); scene.add(o);
    const c = { o, speed: 0, heading: o.rotation.y, steer: 0, kind };
    if (kind === 'car') parkBox(c); cars.push(c);
    return c;
  }

  // two probe circles (front/back) against solid boxes
  function hits(x, z, h, self) {
    const fx = Math.sin(h), fz = Math.cos(h);
    for (const k of self.kind === 'boat' ? [-1.6, 0, 1.6] : [-1.15, 0, 1.15]) {
      const px = x + fx * k, pz = z + fz * k;
      if (!ctx.allowed(self.kind, px, pz)) return true;
      if (self.kind === 'boat') continue;
      for (const b of nearBoxes(px, pz)) {
        if (b === self.box || b.top < 0.6) continue;
        if (px + 0.95 > b.minX && px - 0.95 < b.maxX && pz + 0.95 > b.minZ && pz - 0.95 < b.maxZ) return true;
      }
    }
    return false;
  }

  let driving = null;
  function enter(c) { driving = c; removeBox(c.box); c.box = null; c.heading = c.o.rotation.y; c.speed = 0; }
  // ok(point) decides where you may step out; returns the spot, or null (keep driving)
  function exit(ok) {
    const c = driving; if (!c) return null;
    const h = c.heading, p = c.o.position, spots = [];
    const reach = c.kind === 'boat' ? [3, 4.5, 6, 7.5] : [1.9];
    for (const r of reach) for (let a = 0; a < 8; a++) { const ang = h + Math.PI / 2 + a * Math.PI / 4; spots.push(new THREE.Vector3(p.x + Math.sin(ang) * r, p.y, p.z + Math.cos(ang) * r)); }
    if (c.kind === 'car') spots.push(new THREE.Vector3(p.x - Math.sin(h) * 3, p.y, p.z - Math.cos(h) * 3));
    const spot = spots.find(ok); if (!spot) return null;
    driving = null; c.speed = 0; if (c.kind === 'car') parkBox(c);
    return spot;
  }
  function nearest(p) {
    let best = null, bd = 1e9;
    for (const c of cars) { const d = Math.hypot(c.o.position.x - p.x, c.o.position.z - p.z); if (d < (c.kind === 'boat' ? 6.5 : 3.4) && d < bd) { bd = d; best = c; } }
    return best;
  }

  function update(dt, input) {
    const c = driving; if (!c) return;
    const { throttle, steer, brake } = input;
    // arcade handling
    if (throttle > 0) c.speed += (c.speed < 0 ? 30 : 13) * throttle * dt;
    else if (throttle < 0) c.speed += (c.speed > 0 ? -30 : -9) * -throttle * dt;
    else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 5 * dt);
    if (brake) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 35 * dt);
    c.speed = THREE.MathUtils.clamp(c.speed, c.kind === 'boat' ? -5 : -9, c.kind === 'boat' ? 16 : 28);
    c.steer = THREE.MathUtils.lerp(c.steer, steer, Math.min(1, dt * 8));
    const grip = c.speed / (Math.abs(c.speed) + 3);
    const nh = c.heading - c.steer * grip * 2.1 * dt;
    const nx = c.o.position.x + Math.sin(nh) * c.speed * dt, nz = c.o.position.z + Math.cos(nh) * c.speed * dt;
    if (hits(nx, nz, nh, c)) {
      if (Math.abs(c.speed) > 6) ctx.onCrash?.(Math.abs(c.speed));
      c.speed *= -0.3;
    } else { c.heading = nh; c.o.position.x = nx; c.o.position.z = nz; }
    c.o.rotation.y = c.heading;
    if (c.kind === 'boat') { c.t = (c.t || 0) + dt; c.o.position.y = Math.sin(c.t * 2) * 0.08; c.o.rotation.z = -c.steer * Math.min(1, Math.abs(c.speed) / 12) * 0.18 + Math.sin(c.t * 1.7) * 0.03; return; }
    const g = groundAt(c.o.position.x, c.o.position.z, c.o.position.y);
    c.o.position.y += (g - c.o.position.y) * Math.min(1, dt * 12);
    c.o.rotation.z = -c.steer * Math.min(1, Math.abs(c.speed) / 20) * 0.06;   // a little body roll
  }
  return { add, enter, exit, nearest, update, get driving() { return driving; }, cars };
}
