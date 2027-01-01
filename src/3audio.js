/* ===================== AudioEngine: wszystkie dźwięki syntezowane ===================== */
const AudioEngine = (() => {
  let ac = null, master = null, noise = null, crowd = null, muted = false, quiet = false;
  try { muted = localStorage.getItem('laurilomot_mute') === '1'; } catch (e) { /* brak pamięci: dźwięk włączony */ }
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .55;
      const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function tone(type, f0, f1, dur, vol, at = 0, a = .004, dest) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, a, vol, dur); o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + a + .05); return o;
  }
  function hiss(ft, f0, f1, dur, vol, at = 0, q = 1, a = .005) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = ft; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, a, vol, dur); s.connect(b); b.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + a + .05);
  }
  const clang = (v, b) => [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(i ? 'sine' : 'triangle', b * m, b * m * .985, .5 / (i * .6 + 1), v / (i + 1)));
  const S = {
    click: () => { tone('square', 320, 180, .05, .12); hiss('highpass', 3000, 2500, .03, .08); },
    coin: () => { tone('sine', 1760, 1750, .18, .2); tone('sine', 2637, 2630, .3, .18, .07); },
    equip: () => { tone('sine', 150, 60, .16, .5); hiss('bandpass', 1900, 900, .12, .25, .03, 2); clang(.05, 700); },
    step: () => hiss('lowpass', 900, 300, .09, .28, 0, .7),
    jump: () => { hiss('bandpass', 400, 1200, .2, .2); tone('sine', 160, 330, .18, .12); },
    land: () => { tone('sine', 110, 45, .18, .5); hiss('lowpass', 800, 200, .2, .35); },
    whoosh: () => hiss('bandpass', 700, 2600, .16, .35, 0, 1.6, .04),
    whooshHeavy: () => hiss('bandpass', 260, 1300, .32, .6, 0, 1.2, .1),
    clang: () => { clang(.3, 520); hiss('highpass', 4000, 3000, .06, .3); },
    block: () => { tone('sine', 190, 80, .18, .6); clang(.16, 310); hiss('bandpass', 900, 500, .1, .4); },
    hit: () => { tone('sine', 170, 50, .15, .7); hiss('lowpass', 1500, 300, .12, .6); },
    crit: () => { tone('sine', 220, 32, .42, .95); tone('square', 120, 40, .2, .22); hiss('lowpass', 3200, 200, .32, .8); clang(.16, 420); },
    roar: () => {
      const t = ac.currentTime, f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(); f.type = f2.type = 'bandpass'; f.Q.value = 4; f2.Q.value = 6; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(880, t + .2); f.frequency.linearRampToValueAtTime(420, t + .75); f2.frequency.value = 1500;
      env(g, t, .08, 1.5, .7); f.connect(g); f2.connect(g); g.connect(master); [1, 1.51, .5].forEach(m => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(130 * m, t); o.frequency.linearRampToValueAtTime(215 * m, t + .22); o.frequency.linearRampToValueAtTime(95 * m, t + .8); o.connect(f); o.connect(f2); o.start(t); o.stop(t + .9); });
    },
    fire: () => { hiss('lowpass', 300, 2600, .55, .7, 0, .8, .12); hiss('bandpass', 1200, 300, .5, .4, .4); tone('sine', 90, 40, .6, .5, .35); },
    bolt: () => { hiss('highpass', 1500, 6000, .1, .7); tone('sawtooth', 1400, 60, .22, .4); hiss('lowpass', 2500, 80, .9, .9, .08); },
    stone: () => { for (let i = 0; i < 4; i++) { tone('sine', 120 - i * 12, 40, .2, .5, i * .08); hiss('lowpass', 900, 200, .15, .5, i * .08); } },
    curse: () => { tone('sawtooth', 300, 90, .8, .16, 0, .1); tone('sawtooth', 317, 84, .8, .16, 0, .1); },
    heal: () => [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, .25, .16, i * .07)),
    gulp: () => { [0, .12, .24].forEach(d => tone('sine', 180, 420, .08, .35, d)); },
    stun: () => [1200, 1500, 1200, 1600].forEach((f, i) => tone('sine', f, f * 1.02, .14, .12, i * .09)),
    cheer: () => { hiss('bandpass', 700, 1300, 1.2, .55, 0, .7, .25); hiss('bandpass', 1900, 1500, .9, .2, .1, 1.2, .2); },
    boo: () => { hiss('bandpass', 420, 260, 1, .5, 0, 1.4, .2); tone('sawtooth', 150, 105, .9, .06, 0, .2); },
    splat: () => { hiss('lowpass', 1400, 200, .18, .6); tone('sine', 240, 70, .12, .4); },
    horn: () => [[220, 0, .28], [220, .3, .12], [330, .45, .55]].forEach(([f, d, l]) => { tone('sawtooth', f, f, l, .16, d, .03); tone('triangle', f * 2, f * 2, l, .1, d, .03); }),
    win: () => [[392, 0], [392, .14], [392, .28], [523, .42], [659, .66], [784, .9]].forEach(([f, d], i) => { const l = i === 5 ? .9 : .2; tone('sawtooth', f, f, l, .13, d, .02); tone('triangle', f / 2, f / 2, l, .2, d, .02); tone('square', f * 1.5, f * 1.5, l, .04, d, .02); }),
    lose: () => { tone('sawtooth', 110, 52, 2, .22, 0, .1); tone('sawtooth', 116, 49, 2, .18, 0, .1); tone('sine', 55, 40, 2.4, .5, 0, .1); },
    level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .22, .2, i * .09)),
    dice: () => { for (let i = 0; i < 6; i++) tone('square', 500 + Math.random() * 500, 200, .03, .14, i * .07); },
    nope: () => { tone('square', 160, 120, .12, .16); tone('square', 120, 90, .14, .16, .12); }
  };
  return {
    unlock,
    play(n) { if (!ac || muted || quiet || !S[n] || ac.state !== 'running') return; try { S[n](); } catch (e) { console.warn('dźwięk', n, e); } },
    crowd(on) {
      if (!ac) return; if (crowd) { const c = crowd; crowd = null; c.g.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(() => c.s.stop(), 1500); }
      if (!on) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 520; b.Q.value = .8; g.gain.value = .045; l.frequency.value = .23; lg.gain.value = .018; l.connect(lg); lg.connect(g.gain); s.connect(b); b.connect(g); g.connect(master); s.start(); l.start(); crowd = { s, g };
    },
    setQuiet(q) { quiet = q; },
    get muted() { return muted; },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .55; try { localStorage.setItem('laurilomot_mute', muted ? '1' : '0'); } catch (e) { /* tylko na tę sesję */ } return muted; },
    names: Object.keys(S)
  };
})();
