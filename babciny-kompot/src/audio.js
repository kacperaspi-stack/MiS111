// Dźwięki kuchni syntetyzowane w Web Audio: stukot łyżki, brzęk szkła, kalimba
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
  const glass = (f, at = 0, vol = 0.16) => { tone(f, { at, len: 0.35, vol }); tone(f * 2.76, { at, len: 0.18, vol: vol * 0.5 }); };
  const kalimba = (f, at = 0, vol = 0.28) => { tone(f, { at, len: 0.5, type: 'triangle', vol }); tone(f * 3, { at, len: 0.09, vol: vol * 0.35 }); };
  const stopRattle = () => { clearInterval(rattle); rattle = null; };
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
    bee(n) { tone(210 + n * 45, { len: 0.28, type: 'sawtooth', vol: 0.09, to: 290 + n * 55 }); glass(1700 + n * 220, 0.05); },
    win(ratio) { // im większa wygrana wobec stawki, tym dłuższa melodia
      const notes = [392, 494, 440, 587, 659, 587, 784, 740, 880, 988, 880, 1175];
      const n = ratio >= 50 ? 12 : ratio >= 10 ? 9 : ratio >= 3 ? 6 : 3;
      for (let i = 0; i < n; i++) kalimba(notes[i], i * 0.105);
      if (ratio >= 10) for (let i = 0; i < 6; i++) glass(1568 + (i % 3) * 196, n * 0.105 + i * 0.09);
    },
    collect() { glass(1320); glass(1760, 0.07); },
    card() { hiss(2600, { len: 0.11, vol: 0.3, q: 0.8 }); tone(330, { at: 0.06, len: 0.07, type: 'triangle', vol: 0.15 }); },
    gambleWin(step) { [0, 4, 9].forEach((s, i) => kalimba(440 * 2 ** ((s + step * 2) / 12), 0.1 + i * 0.09)); },
    gambleLose() { tone(300, { at: 0.1, len: 0.5, type: 'triangle', vol: 0.3, to: 95 }); hiss(240, { at: 0.5, len: 0.2, vol: 0.5, q: 0.8 }); }
  };
})();
