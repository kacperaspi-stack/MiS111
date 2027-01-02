// Dźwięki syntetyzowane w Web Audio: stukot bębnów, struny, bębenek, wycie
const Sound = (() => {
  let ctx = null, out = null, noise = null, rattle = null;
  let muted = false;
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5;
      const comp = ctx.createDynamicsCompressor();
      out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function tone(f, { at = 0, len = 0.2, type = 'sine', vol = 0.3, to = f } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(f, { at = 0, len = 0.08, vol = 0.3, q = 1.5 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.3); s.stop(t + len);
  }
  const glass = (f, at = 0, vol = 0.14) => { tone(f, { at, len: 0.35, vol }); tone(f * 2.76, { at, len: 0.18, vol: vol * 0.5 }); };
  const pluck = (f, at = 0, vol = 0.24) => { tone(f, { at, len: 0.42, type: 'triangle', vol }); tone(f * 2, { at, len: 0.16, type: 'square', vol: vol * 0.14 }); };
  const drum = (at = 0, vol = 0.6) => { tone(120, { at, len: 0.22, to: 42, vol }); hiss(220, { at, len: 0.06, vol: vol * 0.5, q: 0.8 }); };
  const wolf = (at = 0) => { // wycie: dwa głosy, które się unoszą i opadają
    for (const [f, v, d] of [[290, 0.13, 0], [435, 0.07, 0.12]]) {
      tone(f, { at: at + d, len: 0.55, type: 'sawtooth', vol: v, to: f * 1.75 });
      tone(f * 1.75, { at: at + d + 0.4, len: 1.0, type: 'triangle', vol: v * 1.7, to: f * 1.3 });
    }
  };
  const stopRattle = () => { clearInterval(rattle); rattle = null; };
  let drive = null;
  return {
    unlock,
    setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 0.5; },
    click() { hiss(1800, { len: 0.035, vol: 0.25 }); tone(520, { len: 0.05, type: 'triangle', vol: 0.14 }); },
    spin() {
      stopRattle();
      let i = 0;
      const tick = () => { hiss(i % 2 ? 900 : 1250, { len: 0.045, vol: 0.2, q: 3 }); if (i % 4 === 0) tone(190, { len: 0.06, type: 'triangle', vol: 0.12 }); i++; };
      tick(); rattle = setInterval(tick, 70);
    },
    stopRattle,
    reelStop(r) { hiss(300, { len: 0.09, vol: 0.5, q: 1 }); tone(140, { len: 0.1, to: 80, vol: 0.35 }); glass(1150 + r * 130, 0.01, 0.07); },
    moon(n) { for (let i = 0; i <= n; i++) glass(880 * 2 ** ([0, 3, 7, 10, 12][i] / 12), i * 0.07, 0.16); drum(0, 0.3); },
    win(ratio) { // im większa wygrana wobec stawki, tym dłuższa melodia
      const notes = [220, 262, 330, 294, 349, 440, 392, 523, 440, 587, 659, 880];
      const n = ratio >= 50 ? 12 : ratio >= 10 ? 9 : ratio >= 3 ? 6 : 3;
      for (let i = 0; i < n; i++) { pluck(notes[i] * 1.5, i * 0.1); if (n > 6 && i % 3 === 0) drum(i * 0.1, 0.4); }
      if (ratio >= 10) for (let i = 0; i < 8; i++) glass(1320 + (i % 4) * 220, n * 0.1 + i * 0.08);
      if (ratio >= 50) wolf(n * 0.1);
    },
    howl() { wolf(); drum(0, 0.5); },
    berry() { glass(1046, 0, 0.07); },
    fanfare() { [220, 330, 440, 523, 659, 880].forEach((f, i) => { pluck(f, i * 0.13, 0.3); drum(i * 0.13, 0.35); }); wolf(0.8); },
    chest(big) { hiss(700, { len: 0.16, vol: 0.4, q: 2 }); drum(0.02, 0.4); (big ? [659, 784, 988, 1319, 1568] : [659, 880]).forEach((f, i) => pluck(f, 0.1 + i * 0.08)); },
    drive(on) { // rytm w tle darmowych spinów
      clearInterval(drive); drive = null;
      if (!on) return;
      let i = 0; const bass = [110, 110, 131, 110, 147, 131, 98, 98];
      drive = setInterval(() => { tone(bass[i % 8], { len: 0.2, type: 'triangle', vol: 0.16 }); if (i % 2 === 0) drum(0, 0.2); else hiss(5000, { len: 0.03, vol: 0.06 }); i++; }, 230);
    },
    collect() { glass(1320); glass(1760, 0.07); glass(2093, 0.13); },
    card() { hiss(2600, { len: 0.11, vol: 0.3, q: 0.8 }); tone(330, { at: 0.06, len: 0.07, type: 'triangle', vol: 0.15 }); },
    gambleWin(step) { [0, 3, 7, 12].forEach((s, i) => pluck(440 * 2 ** ((s + step * 2) / 12), 0.1 + i * 0.08)); },
    gambleLose() { tone(300, { at: 0.1, len: 0.5, type: 'triangle', vol: 0.3, to: 95 }); drum(0.5, 0.5); }
  };
})();
