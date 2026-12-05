// Vibe-Cola: any vending machine sells a can. It pops into your hand (parented to the
// character's arm-right bone, so it moves with you), you carry it a moment, raise it to your
// mouth and drink, then toss the empty: it bounces, lies on the ground for 10 s and shrinks away.
import * as THREE from 'three';

// Kenney mini characters, native units: the hand sits at the end of arm-right along -x;
// the face is the +z side of the head bone, mouth about a quarter of the way up the head.
const HAND = new THREE.Vector3(-0.235, -0.01, 0.06);
const ARM_DIR = HAND.clone().normalize();
const MOUTH = new THREE.Vector3(0, 0.07, 0.27);

export function createCola({ scene, sfx, groundAt }) {
  const label = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#3fd3c3'); g.addColorStop(1, '#1f9e93');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#10151D'; x.fillRect(0, 96, 256, 10);
    x.fillStyle = '#F2C06B'; x.font = '900 34px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const cx of [64, 192]) { x.fillText('VIBE', cx, 42); x.font = '700 22px system-ui'; x.fillText('COLA', cx, 72); x.font = '900 34px system-ui'; }
    x.fillStyle = '#ffffff'; for (const cx of [10, 128, 246]) { x.beginPath(); x.moveTo(cx, 30); x.lineTo(cx + 5, 50); x.lineTo(cx - 5, 50); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const side = new THREE.MeshStandardMaterial({ map: label, roughness: 0.35, metalness: 0.3 });
  const cap = new THREE.MeshStandardMaterial({ color: '#d7dde3', roughness: 0.3, metalness: 0.7 });
  const geo = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 18);
  const cans = [];
  let current = null, armW = 0;   // armW: how far the arm is lifted to the mouth (0..1)

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const fwd = f => new THREE.Vector3(Math.sin(f), 0, Math.cos(f));
  const right = f => new THREE.Vector3(-Math.cos(f), 0, Math.sin(f));
  const bones = o => o && (o.userData.colaBones ??= { arm: o.getObjectByName('arm-right'), head: o.getObjectByName('head') });

  // world-space hand point (bone when the avatar has one, otherwise an offset from the body)
  function handWorld(p, out) {
    const b = bones(p.obj);
    if (b?.arm) return b.arm.localToWorld(out.copy(HAND));
    return out.copy(p.obj.position).addScaledVector(right(p.face), 0.34).addScaledVector(fwd(p.face), 0.28).setY(p.obj.position.y + 0.55);
  }
  // can orientation while drinking: tipped back toward the face
  const drinkQuat = (face, tilt, out) => out.setFromEuler(e1.set(-tilt, face, 0, 'YXZ'));

  function buy(machinePos) {
    if (current) return false;
    const mesh = new THREE.Mesh(geo, [side, cap, cap]); mesh.castShadow = true;
    mesh.position.copy(machinePos).setY(machinePos.y + 0.6); scene.add(mesh);
    current = { mesh, state: 'pop', t: 0, from: mesh.position.clone(), machine: machinePos.clone(), gulps: 0, held: false };
    cans.push(current); sfx?.clunk?.();
    return true;
  }
  const isHolding = () => !!current;

  function grab(c, p) {   // parent the can to the hand so it follows every step
    const b = bones(p.obj); c.held = true;
    if (b?.arm) {
      b.arm.add(c.mesh); c.mesh.position.copy(HAND);
      c.mesh.scale.setScalar(1 / b.arm.getWorldScale(v1).x); c.mesh.quaternion.identity();
    } else { p.obj.attach(c.mesh); c.local = c.mesh.position.clone(); }
  }
  function release(c) { scene.attach(c.mesh); c.mesh.scale.setScalar(1); c.held = false; }

  // aim the arm bone so the hand reaches the mouth, blended over the playing animation by armW
  function liftArm(p) {
    const b = bones(p.obj); if (!b?.arm || !b.head || armW <= 0) return;
    p.obj.updateMatrixWorld(true);
    const shoulder = b.arm.getWorldPosition(v1), mouth = b.head.localToWorld(v2.copy(MOUTH));
    const dir = mouth.sub(shoulder).normalize();
    b.arm.parent.getWorldQuaternion(q1).invert(); dir.applyQuaternion(q1);
    q2.setFromUnitVectors(ARM_DIR, dir);
    b.arm.quaternion.slerp(q2, armW);
    b.arm.updateMatrixWorld(true);
  }
  // set a held can's world orientation (it lives in bone space)
  function orientHeld(m, worldQ) { m.parent.getWorldQuaternion(q1).invert(); m.quaternion.copy(q1.multiply(worldQ)); }

  // call after the character's animation mixer; returns true when a can was just finished
  function update(dt, player) {
    let finished = false;
    const target = current && (current.state === 'raise' || current.state === 'drink') ? 1 : 0;
    armW += (target - armW) * Math.min(1, dt * (target ? 7 : 5));
    if (armW < 0.01) armW = 0;
    liftArm(player);
    for (let i = cans.length - 1; i >= 0; i--) {
      const c = cans[i], m = c.mesh; c.t += dt;
      if (c.state === 'pop') {           // arcs out of the machine into your hand
        const u = Math.min(1, c.t / 0.55), to = handWorld(player, v1);
        m.position.lerpVectors(c.from, to, u).y += Math.sin(Math.PI * u) * 0.7;
        m.rotation.set(0, player.face, Math.sin(u * 12) * 0.3);
        if (u >= 1) { c.state = 'carry'; c.t = 0; grab(c, player); }
      } else if (c.state === 'carry') {  // in your hand: walk around with it for a moment
        if (!bones(player.obj)?.arm) { m.position.copy(c.local); }
        if (c.t > 0.8) { c.state = 'raise'; c.t = 0; }
      } else if (c.state === 'raise') {  // up to the mouth, tipping back
        const u = Math.min(1, c.t / 0.45);
        if (bones(player.obj)?.arm) orientHeld(m, drinkQuat(player.face, u * 1.7, q2));
        if (c.t > 0.5) { c.state = 'drink'; c.t = 0; sfx?.fizz?.(); }
      } else if (c.state === 'drink') {  // gulping
        if (bones(player.obj)?.arm) orientHeld(m, drinkQuat(player.face, 1.7 + Math.sin(c.t * 9) * 0.08, q2));
        if (c.t > c.gulps * 0.45 + 0.15 && c.gulps < 4) { c.gulps++; sfx?.gulp?.(); }
        if (c.t > 2) {                  // done: toss it over the shoulder
          release(c);
          c.state = 'fly'; c.t = 0; current = null; finished = true;
          // thrown away from the machine (never onto it), a little to the side
          const away = player.obj.position.clone().sub(c.machine).setY(0);
          if (away.lengthSq() < 0.01) away.copy(fwd(player.face)).negate();
          away.normalize(); c.vel = away.clone().multiplyScalar(2.2).add(new THREE.Vector3(-away.z, 0, away.x).multiplyScalar(1.2)); c.vel.y = 3.6;
          c.spin = new THREE.Vector3(8 + Math.random() * 6, 0, 5 + Math.random() * 5); c.bounced = false;
          sfx?.ahh?.();
        }
      } else if (c.state === 'fly') {    // ballistic, one small bounce, then it lies on its side
        c.vel.y -= 9.8 * dt; m.position.addScaledVector(c.vel, dt);
        m.rotation.x += c.spin.x * dt; m.rotation.z += c.spin.z * dt;
        const g = groundAt(m.position.x, m.position.z, m.position.y + 0.3) + 0.075;
        if (m.position.y <= g && c.vel.y < 0) {
          m.position.y = g; sfx?.clink?.();
          if (!c.bounced && Math.abs(c.vel.y) > 1.2) { c.bounced = true; c.vel.y *= -0.35; c.vel.x *= 0.45; c.vel.z *= 0.45; c.spin.multiplyScalar(0.4); }
          else { c.state = 'ground'; c.t = 0; m.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0, 'YXZ'); }
        }
      } else if (c.state === 'ground') { // 10 seconds, then shrink away
        if (c.t > 9.4) m.scale.setScalar(Math.max(0.01, 1 - (c.t - 9.4) / 0.6));
        if (c.t >= 10) { scene.remove(m); cans.splice(i, 1); }
      }
    }
    return finished;
  }
  // drop a held can if the avatar is swapped (the old body is going away)
  function dropHeld() { if (current?.held) { release(current); current.state = 'drink'; current.t = 2; } }
  return { buy, update, isHolding, dropHeld, count: () => cans.length };
}
