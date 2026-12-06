// The world's sound bed, all synthesized: waves that swell when you are near the water, birds by
// day and crickets by night on land, Club Vibe's beat getting louder as you walk up to it, and the
// planes' rumble as they pass. Plus Tribe FM, a three-station radio for the phone (lo-fi,
// synthwave, tropical chill) generated live in the browser.
export function createAmbience({ game, islands, player, club, planes, nightAmount }) {
  let ready = false, ac, out, waves, wavesG, rumbleG, cricketT = 0, birdT = 3, beatT = 0, beatN = 0;
  function init() {
    if (ready) return true;
    ac = game.audio?.(); const master = game.master?.(); if (!ac || !master) return false;
    out = ac.createGain(); out.gain.value = 0.9; out.connect(master);
    // brown noise loop for the sea and the planes
    const len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const loop = (freq) => { const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = freq; const g = ac.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(out); src.start(); return g; };
    wavesG = loop(700); rumbleG = loop(260);
    ready = true; return true;
  }
  const tone = (f, t0, dur, type, vol, f2) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  };
  function bird() { const base = 2200 + Math.random() * 1600; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) tone(base * (0.9 + Math.random() * 0.25), k * 0.12, 0.09, 'sine', 0.035, base * 1.35); }
  function cricket() { for (let k = 0; k < 3; k++) tone(4600, k * 0.05, 0.03, 'triangle', 0.012); }

  function update(dt, t) {
    if (game.muted || !init()) return;
    const p = player.pos, k = nightAmount();
    // how much water is around you: sample a ring of points
    let wet = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (islands.landHeight(p.x + Math.cos(a) * 9, p.z + Math.sin(a) * 9) <= 0.36) wet++; }
    const sea = (wet / 8) * (0.55 + 0.45 * Math.sin(t * 0.45)) * 0.32;
    wavesG.gain.setTargetAtTime(sea, ac.currentTime, 0.4);
    const onLand = islands.landHeight(p.x, p.z) > 0.36;
    birdT -= dt; if (onLand && birdT <= 0) { birdT = 2 + Math.random() * 6; if (k < 0.5) bird(); }
    cricketT -= dt; if (onLand && k > 0.5 && cricketT <= 0) { cricketT = 0.6 + Math.random() * 0.8; cricket(); }
    // the club's beat, by distance
    const dc = club ? Math.hypot(p.x - club.x, p.z - club.z) : 1e9;
    beatT -= dt;
    if (dc < 120 && beatT <= 0) { beatT = 0.47; beatN++; const v = Math.max(0, 1 - dc / 120) ** 2 * 0.5; if (v > 0.005) { tone(110, 0, 0.12, 'sine', v, 45); if (beatN % 2) tone(7000, 0, 0.03, 'square', v * 0.05); } }
    // planes overhead or taxiing nearby
    let roar = 0; for (const pl of planes()) if (pl.visible) roar = Math.max(roar, Math.max(0, 1 - pl.position.distanceTo(p) / 160));
    rumbleG.gain.setTargetAtTime(roar * roar * 0.55, ac.currentTime, 0.3);
  }

  // ---------------------------------------------------------------- Tribe FM
  const STATIONS = {
    lofi: { name: 'Lo-fi beats', bpm: 78, chords: [[57, 60, 64, 67], [55, 59, 62, 65], [53, 57, 60, 64], [52, 55, 59, 62]], lead: 'triangle', pad: 'triangle', swing: 0.12, crackle: true },
    synth: { name: 'Synthwave', bpm: 100, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], lead: 'sawtooth', pad: 'sawtooth', swing: 0, arp: true },
    tropic: { name: 'Tropical chill', bpm: 92, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]], lead: 'sine', pad: 'triangle', swing: 0.08, pluck: true },
  };
  let radio = null;   // { key, timer, step, next, bus }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function radioNote(bus, m, t, dur, type, vol) { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'sawtooth' ? 1800 : 2600; o.type = type; o.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05); }
  function radioDrum(bus, kind, t, vol) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.15); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.25); return; }
    const len = ac.sampleRate * (kind === 's' ? 0.18 : 0.04), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = kind === 's' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 's' ? 1800 : 7000; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  }
  function schedule() {
    const st = STATIONS[radio.key], spb = 60 / st.bpm / 2;   // eighth notes
    while (radio.next < ac.currentTime + 0.25) {
      const t = radio.next + (radio.step % 2 ? st.swing * spb : 0), s = radio.step % 16, bar = Math.floor(radio.step / 16) % st.chords.length, ch = st.chords[bar];
      if (s === 0) for (const m of ch) radioNote(radio.bus, m, t, spb * 15, st.pad, 0.045);
      if (s % 8 === 0 || (s === 11 && st.bpm < 95)) radioDrum(radio.bus, 'k', t, 0.5);
      if (s === 4 || s === 12) radioDrum(radio.bus, 's', t, 0.16);
      radioDrum(radio.bus, 'h', t, s % 2 ? 0.035 : 0.06);
      if (st.arp) radioNote(radio.bus, ch[s % ch.length] + 12, t, spb * 0.9, st.lead, 0.035);
      else if (st.pluck && s % 3 === 0) radioNote(radio.bus, ch[(s / 3) % ch.length] + 12, t, spb * 1.6, st.lead, 0.05);
      else if (s % 4 === 2 && Math.random() < 0.7) radioNote(radio.bus, ch[Math.floor(Math.random() * ch.length)] + 12, t, spb * 2.5, st.lead, 0.04);
      radioNote(radio.bus, ch[0] - 12, t, spb * 0.8, 'sine', s % 4 === 0 ? 0.09 : 0);
      radio.step++; radio.next += spb;
    }
  }
  function radioPlay(key) {
    if (!init()) return false;
    radioStop(false);
    const bus = ac.createGain(); bus.gain.value = 0.7; bus.connect(out);
    radio = { key, step: 0, next: ac.currentTime + 0.1, bus, timer: setInterval(() => radio && schedule(), 60) };
    game.music?.(false); return true;
  }
  function radioStop(resumeMusic = true) { if (!radio) return; clearInterval(radio.timer); const b = radio.bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.1); setTimeout(() => b.disconnect(), 600); radio = null; if (resumeMusic && !game.muted) game.music?.(true); }
  return { update, radio: { stations: () => Object.entries(STATIONS).map(([key, s]) => ({ key, name: s.name, bpm: s.bpm })), play: radioPlay, stop: radioStop, playing: () => radio?.key || null } };
}
