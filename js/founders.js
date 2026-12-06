// The buildathon's founders get landmark rooms: same plot as everyone (the brief's shared
// footprint), but a taller building with a turning gold crown, two light beams you can see from
// across the map, a "HACKATHON FOUNDER" banner, gold flags on the plot corners and a plaque.
import * as THREE from 'three';

export const FOUNDERS = {
  tommyyipxyz: { who: 'Tommy', role: 'Buildathon host' },
  yiplabs: { who: 'Hunter', role: 'Buildathon co-founder' },
};
export const EXTRA_FLOORS = 3;

function textTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function addFounderLandmark(parent, { height, size, accent, name, who, role }) {
  const g = new THREE.Group(); parent.add(g);
  const gold = new THREE.MeshStandardMaterial({ color: '#F2C06B', metalness: 0.6, roughness: 0.3, emissive: '#7a5a12', emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const gem = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.8, roughness: 0.2 });
  const hs = size / 2;

  // crown on the roof
  const crown = new THREE.Group(); crown.position.y = height + 0.3; g.add(crown);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.5, 24), gold); ped.position.y = 0.25; crown.add(ped);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 1.1, 24, 1, true), gold); band.position.y = 1.05; crown.add(band);
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2, spike = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.7, 8), gold);
    spike.position.set(Math.cos(a) * 2.05, 2.4, Math.sin(a) * 2.05); crown.add(spike);
    const j = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gem); j.position.set(Math.cos(a) * 2.05, 3.4, Math.sin(a) * 2.05); crown.add(j);
  }
  crown.traverse(o => { if (o.isMesh) o.castShadow = true; });

  // two light beams up into the sky
  const beams = ['#F2C06B', accent].map((c, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.6, 70, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(i ? 0.8 : -0.8, height + 36, 0); m.rotation.z = i ? -0.14 : 0.14; g.add(m); return m;
  });

  // banner across the front of the building
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.86, size * 0.2), new THREE.MeshBasicMaterial({ map: textTex(1024, 240, (x, w, h) => {
    x.fillStyle = '#10151D'; x.fillRect(0, 0, w, h); x.strokeStyle = '#F2C06B'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#F2C06B'; x.font = '900 92px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★ HACKATHON FOUNDER ★', w / 2, h / 2 + 4);
  }) }));
  banner.position.set(0, height - 1.3, hs + 0.4); g.add(banner);

  // gold flags on the four corners of the plot
  const flags = [], poles = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: '#F2C06B', side: THREE.DoubleSide, roughness: 0.6 });
  const flagMat2 = new THREE.MeshStandardMaterial({ color: accent, side: THREE.DoubleSide, roughness: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: '#2f3640', metalness: 0.5, roughness: 0.4 });
  for (const [k, [x, z]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (hs + 0.8), b * (hs + 0.8)]).entries()) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 7, 8), steel); pole.position.set(x, 3.5, z); pole.castShadow = true; g.add(pole); poles.push(pole);
    const pivot = new THREE.Group(); pivot.position.set(x, 6.3, z); g.add(pivot);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 6, 1).translate(0.9, 0, 0), k % 2 ? flagMat2 : flagMat); pivot.add(flag);
    flags.push({ pivot, flag, base: flag.geometry.attributes.position.array.slice(), phase: k });
  }

  // a plaque at the front of the plot
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.6), new THREE.MeshStandardMaterial({ color: '#2b3440', roughness: 0.6 }));
  plinth.position.set(-hs + 1.6, 0.55, hs + 2.0); plinth.castShadow = true; g.add(plinth);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.95), new THREE.MeshBasicMaterial({ map: textTex(512, 200, (x, w, h) => {
    x.fillStyle = '#F2C06B'; x.fillRect(0, 0, w, h); x.fillStyle = '#10151D'; x.textAlign = 'center';
    x.font = '800 46px system-ui'; x.fillText(`${who} · ${name}`, w / 2, 78, w - 30);
    x.font = '600 34px system-ui'; x.fillText(role, w / 2, 142, w - 30);
  }) }));
  plaque.position.set(-hs + 1.6, 0.6, hs + 2.31); g.add(plaque);

  function update(t) {
    crown.rotation.y = t * 0.4;
    beams.forEach((b, i) => { b.material.opacity = 0.12 + 0.07 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2)); b.rotation.y = t * 0.25 * (i ? -1 : 1); });
    for (const f of flags) {   // a ripple along the cloth
      const a = f.flag.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) { const x0 = f.base[i * 3]; a.setZ(i, Math.sin(t * 4 + x0 * 2.2 + f.phase) * 0.12 * x0); }
      a.needsUpdate = true;
    }
  }
  return { group: g, update, colliders: [plinth, ...poles] };
}
