/* ===================== Renderer, część 2: sceny, tłum, cząsteczki, animacje ===================== */
const Renderer = (() => {
  const W = 1024, H = 680, GY = 452, { POSE, mix, cel, P, poly, circ, line, at, tint, INK } = Rig, PI = Math.PI;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cv, c, dpr = 1, scene = 'title', time = 0, last = 0, tweens = [], parts = [], floats = [], trails = [], shots = [], hitstop = 0, shake = 0, excite = 0, flash = null, speed = 1, actors = [], bubble = null, pit = false, theme = 0, doll = null, bgCache = {}, crowd = [], petals = 0;
  const ux = x => 92 + x * 8.4;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = { io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out: t => 1 - (1 - t) ** 3, in: t => t * t * t, lin: t => t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

  function init(canvas) { cv = canvas; c = cv.getContext('2d'); last = performance.now(); requestAnimationFrame(tick); }
  function resize(scale) { const k = clamp(scale * (window.devicePixelRatio || 1), .5, 2.5); if (cv.width === Math.round(W * k)) return; dpr = k; cv.width = Math.round(W * k); cv.height = Math.round(H * k); bgCache = {}; }
  function tick(now) { let dt = Math.min(.05, (now - last) / 1000); last = now; try { step(dt); } catch (e) { console.error(e); } requestAnimationFrame(tick); }
  function anim(dur, fn, e = ease.io) { return new Promise(res => tweens.push({ t: 0, dur: Math.max(.001, dur), fn, e, res })); }
  const wait = s => anim(s, () => {});
  function step(dt) {
    time += dt; let g = dt * speed; if (hitstop > 0) { hitstop -= dt; g = 0; }
    for (const w of [...tweens]) { w.t += g; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k), k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); } }
    parts = parts.filter(p => { p.life -= g; p.vy += p.g * g; p.x += p.vx * g; p.y += p.vy * g; p.r += p.vr * g; if (p.y > p.floor) { p.y = p.floor; p.vx *= .5; p.vy *= -.25; p.vr = 0; } return p.life > 0; });
    floats = floats.filter(f => (f.t += g) < f.dur); trails = trails.filter(t => (t.life -= g) > 0); if (flash && (flash.t -= dt) <= 0) flash = null;
    if (bubble && (bubble.t -= dt) <= 0) bubble = null; shake = Math.max(0, shake - dt * 26); excite = Math.max(.12, excite - dt * .55);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); SC[scene]();
  }
  function bg(key, paint) { if (!bgCache[key]) { const k = Object.keys(bgCache); if (k.length > 5) delete bgCache[k[0]]; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const g = o.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); paint(g); bgCache[key] = o; } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bgCache[key], 0, 0); c.restore(); }

  /* ---------- Arena ---------- */
  const THEMES = [
    { sky: ['#63b3d6', '#8fcbe0', '#c4e4e6'], stone: '#d9b988', dark: '#a98556', sand: '#e6c27c', sand2: '#cfa65e', ban: '#a3262a', cloud: '#eef6f2' },
    { sky: ['#3f7fb0', '#6aa9c9', '#f0d9a6'], stone: '#cfa877', dark: '#96704a', sand: '#dcb26a', sand2: '#bd9049', ban: '#2f5d8a', cloud: '#f7e7c8' },
    { sky: ['#4b2c55', '#a8475a', '#ef9a55'], stone: '#b27d5d', dark: '#70463c', sand: '#cf9660', sand2: '#a86c42', ban: '#7c1420', cloud: '#f4b27a' }
  ];
  function arenaBg(T) { return g => {
    T.sky.forEach((s, i) => { g.fillStyle = s; g.fillRect(0, i * 46, W, 300); });
    g.fillStyle = T.cloud; for (const [x, y, s] of [[140, 40, 1], [520, 22, .7], [820, 54, 1.2]]) { g.beginPath(); g.ellipse(x, y, 52 * s, 9 * s, 0, 0, 7); g.ellipse(x + 30 * s, y - 7 * s, 30 * s, 10 * s, 0, 0, 7); g.fill(); }
    /* górna arkada */
    const arch = (x, y, w, h, col) => { const p = P(q => { q.moveTo(x, y + h); q.lineTo(x, y + w / 2); q.arc(x + w / 2, y + w / 2, w / 2, PI, 0); q.lineTo(x + w, y + h); q.closePath(); }); cel(g, p, col, { sh: tint(col, -.3), dx: -6, dy: 5, lw: 2.2 }); };
    const curve = (y, bow) => q => { q.moveTo(-10, y - bow); q.quadraticCurveTo(W / 2, y + bow, W + 10, y - bow); };
    cel(g, P(q => { curve(72, 14)(q); q.lineTo(W + 10, 330); q.lineTo(-10, 330); q.closePath(); }), T.stone, { dx: 0, dy: 6 });
    for (let i = 0; i < 17; i++) { const x = -6 + i * 62, k = (x + 20 - W / 2) / (W / 2), y = 88 + (1 - k * k) * 14 - 7; arch(x, y, 40, 62, '#5c3b32'); }
    for (let i = 0; i <= 17; i++) { const x = -18 + i * 62, k = (x + 5 - W / 2) / (W / 2), y = 76 + (1 - k * k) * 14 - 7; cel(g, P(q => q.rect(x, y, 10, 78)), tint(T.stone, .12), { lw: 2, dx: 3, dy: 0 }); cel(g, P(q => q.rect(x - 4, y - 3, 18, 7)), tint(T.stone, .25), { lw: 2, dx: 1, dy: 1 }); }
    /* trybuny: tło pod tłum */
    cel(g, P(q => { q.moveTo(-10, 158); q.quadraticCurveTo(W / 2, 186, W + 10, 158); q.lineTo(W + 10, 322); q.lineTo(-10, 322); q.closePath(); }), T.dark, { dx: 0, dy: 5 });
    for (let r = 1; r < 5; r++) { g.strokeStyle = tint(T.dark, -.3); g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 158 + r * 32); g.quadraticCurveTo(W / 2, 178 + r * 32, W + 10, 158 + r * 32); g.stroke(); }
  }; }
  function arenaFront(T) { return g => {
    /* mur areny */
    cel(g, P(q => { q.moveTo(-10, 306); q.quadraticCurveTo(W / 2, 322, W + 10, 306); q.lineTo(W + 10, 400); q.lineTo(-10, 400); q.closePath(); }), T.stone, { dx: 0, dy: 7, sh: tint(T.stone, .3) });
    g.strokeStyle = tint(T.stone, -.3); g.lineWidth = 1.8; for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const x = i * 76 + (r % 2) * 38 - 20, y = 330 + r * 22; g.strokeRect(x, y, 76, 22); }
    for (const x of [70, 330, 694, 954]) { cel(g, P(q => { q.moveTo(x - 24, 312); q.lineTo(x + 24, 312); q.lineTo(x + 24, 372); q.lineTo(x, 388); q.lineTo(x - 24, 372); q.closePath(); }), T.ban, { lw: 2.4 }); at(g, x, 342, 0, () => { g.fillStyle = '#eab93a'; for (let i = 0; i < 7; i++) at(g, 0, 0, i * PI / 3.5, () => g.fill(poly(-3, -7, 0, -16, 3, -7))); g.fill(circ(0, 0, 6)); }); }
    /* brama */
    const gate = P(q => { q.moveTo(462, 402); q.lineTo(462, 346); q.quadraticCurveTo(512, 300, 562, 346); q.lineTo(562, 402); q.closePath(); }); cel(g, gate, '#2b1b18', { dx: 0, dy: 0, lw: 5 }); g.save(); g.clip(gate); for (let x = 470; x < 562; x += 15) line(g, '#77706c', 4, x, 300, x, 402); for (const y of [345, 372]) line(g, '#77706c', 4, 460, y, 564, y); g.restore();
    /* piach */
    g.fillStyle = T.sand; g.fillRect(0, 398, W, H); line(g, INK, 3, -5, 398, W + 5, 398); g.fillStyle = tint(T.sand, -.16); g.fillRect(0, 400, W, 9); g.fillStyle = T.sand2;
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const y = 415 + r() * 240; g.beginPath(); g.ellipse(r() * W, y, 18 + r() * 50, 2 + r() * 3, 0, 0, 7); g.fill(); } g.fillStyle = tint(T.sand, .3); for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * W, 415 + r() * 240, 10 + r() * 30, 1.6, 0, 0, 7); g.fill(); } g.fillStyle = tint(T.sand2, -.25); for (let i = 0; i < 40; i++) g.fillRect(r() * W, 412 + r() * 240, 3, 2);
    /* boczne kolumny z kolcami */
    for (const d of [-1, 1]) { const x = d < 0 ? 22 : W - 22; cel(g, P(q => q.rect(x - 24, 130, 48, 330)), tint(T.stone, .1), { dx: d < 0 ? 12 : -12, dy: 0, lw: 3 }); for (const k of [-10, 2, 13]) line(g, tint(T.stone, -.25), 2, x + k, 150, x + k, 440); cel(g, P(q => q.roundRect(x - 33, 118, 66, 20, 4)), tint(T.stone, .25), { lw: 3 }); cel(g, P(q => q.roundRect(x - 33, 446, 66, 20, 4)), tint(T.stone, .2), { lw: 3 }); for (const y of [340, 366, 392, 418]) cel(g, poly(x + (d < 0 ? 24 : -24), y - 8, x + (d < 0 ? 52 : -52), y, x + (d < 0 ? 24 : -24), y + 8), '#9aa1a8', { lw: 2.2 }); }
  }; }
  function pitBg(g) {
    const a = ux(46.6), b = ux(53.4), y = GY - 4; cel(g, P(q => q.ellipse((a + b) / 2, y + 8, (b - a) / 2 + 9, 17, 0, 0, PI * 2)), '#8a5f38', { dx: 0, dy: 2, lw: 3 }); cel(g, P(q => q.ellipse((a + b) / 2, y + 9, (b - a) / 2 + 2, 12, 0, 0, PI * 2)), '#2a1712', { dx: 0, dy: 0 });
    for (let i = 0; i < 6; i++) { const x = a + 4 + i * (b - a - 8) / 5, h = i % 2 ? 24 : 18; cel(g, poly(x - 5, y + 12, x, y + 10 - h, x + 5, y + 12), '#a9b0b6', { lw: 2 }); }
  }
  /* ---------- Tłum ---------- */
  const CC = ['#7f4c38', '#9b6a45', '#5a3a4a', '#4d5a6b', '#8a7350', '#6b2f33', '#56663f', '#a08a68'];
  for (let r = 0; r < 5; r++) for (let i = 0; i < 40; i++) crowd.push({ x: i * 26.4 + (r % 2) * 13 + Math.sin(i * 7 + r) * 4, r, c: CC[(i * 5 + r * 3) % 8], p: (i * 1.7 + r * 2.3) % 6.28, s: .8 + ((i * 7 + r * 3) % 5) * .06, arm: (i * 3 + r) % 4 === 0, flag: (i * 11 + r * 7) % 37 === 0 });
  function drawCrowd() {
    for (const m of crowd) {
      const k = (m.x - W / 2) / (W / 2), hop = Math.abs(Math.sin(time * (3 + excite * 7) + m.p)) * excite * 15 * (calm ? .3 : 1), y = 188 + m.r * 29 + (1 - k * k) * 9 - hop, s = m.s; c.fillStyle = m.r < 2 ? tint(m.c, -.18) : m.c;
      c.beginPath(); c.ellipse(m.x, y + 15, 10 * s, 13 * s, 0, 0, 7); c.fill(); c.beginPath(); c.arc(m.x, y - 2, 6.4 * s, 0, 7); c.fillStyle = tint(m.c, .28); c.fill();
      if (excite > .42 && m.arm || m.flag) { c.strokeStyle = tint(m.c, .28); c.lineWidth = 3.4; c.beginPath(); c.moveTo(m.x - 7, y + 8); c.lineTo(m.x - 11, y - 11); c.moveTo(m.x + 7, y + 8); c.lineTo(m.x + 12, y - 12); c.stroke(); }
      if (m.flag) { c.fillStyle = THEMES[theme].ban; c.beginPath(); const w = Math.sin(time * 5 + m.p) * 3; c.moveTo(m.x + 12, y - 30); c.lineTo(m.x + 34, y - 27 + w); c.lineTo(m.x + 30, y - 14 + w); c.lineTo(m.x + 12, y - 15); c.fill(); line(c, INK, 2, m.x + 12, y - 31, m.x + 12, y); }
    }
  }
  function arena() { const T = THEMES[theme]; bg('a' + theme, arenaBg(T)); drawCrowd(); bg('f' + theme, arenaFront(T)); if (pit) pitBg(c); }

  /* ---------- Aktorzy ---------- */
  function actor(look, gear, x, dir) { return { look, gear: { ...gear }, x, y: 0, dir, pose: { ...POSE.idle }, base: 'idle', face: 'neutral', t0: Math.random() * 6, sway: 0, flash: 0, alpha: 1, stun: 0, scale: 1.06, held: null, fx: {}, walk: 0 }; }
  function drawActor(a) {
    const jump = a.y; c.save(); c.fillStyle = 'rgba(50,25,10,.32)'; c.beginPath(); c.ellipse(ux(a.x), GY + 6, a.pose.rot < -.7 ? 100 : 48 - jump * .1, 9, 0, 0, 7); c.fill();
    c.translate(ux(a.x), GY - jump); c.scale(a.dir * a.scale, a.scale); if (a.pose.rot < -.3) c.translate(50 * Math.min(1, -a.pose.rot), 0);
    const r = Rig.draw(c, a.look, a.gear, a.pose, { t: time + a.t0, face: a.face, sway: a.sway, blink: (time + a.t0) % 3.7 < .12, breath: a.pose.rot < -.5 ? .2 : 1, held: a.held }); c.restore();
    const v = p => [p[0] / dpr, p[1] / dpr]; a.tip = v(r.tip); a.base2 = v(r.base); a.head = v(r.head); a.mid = v(r.mid);
    if (a.trail) { a.trail.pts.push([a.tip, a.base2]); if (a.trail.pts.length > 12) a.trail.pts.shift(); }
    if (a.stun) for (let i = 0; i < 4; i++) { const q = time * 4 + i * PI / 2; at(c, a.head[0] + Math.cos(q) * 30, a.head[1] - 8 + Math.sin(q) * 8, q, () => star(c, 7, '#f7d84a')); }
    if (a.fx.burn && Math.random() < .4) spark(a.mid[0] + rnd(-20, 20), a.mid[1] + rnd(-10, 50), 1, '#ef7d1a', 30, -120);
    if (a.fx.bleed && Math.random() < .08) spark(a.mid[0] + rnd(-12, 12), a.mid[1], 1, '#a3182a', 20, 300);
  }
  const star = (g, r, col) => { const p = P(q => { for (let i = 0; i < 10; i++) { const a = i * PI / 5, k = i % 2 ? r * .45 : r; i ? q.lineTo(Math.cos(a) * k, Math.sin(a) * k) : q.moveTo(k, 0); } q.closePath(); }); g.fillStyle = col; g.fill(p); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(p); };
  function setPose(a, to, dur, e) { const from = { ...a.pose }, tgt = typeof to === 'string' ? POSE[to] : to; return anim(dur, k => { a.pose = mix(from, tgt, k); }, e); }

  /* ---------- Cząsteczki ---------- */
  function spark(x, y, n, col, sp, g = 500, size = 4) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.3, sp * .3), g, life: rnd(.3, .8), col, s: rnd(size * .5, size), r: 0, vr: rnd(-9, 9), floor: GY + rnd(0, 16), k: 0 }); }
  const dust = (x, n = 8) => { for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-20, 20), y: GY + rnd(-2, 6), vx: rnd(-60, 60), vy: rnd(-50, -8), g: 40, life: rnd(.3, .7), col: tint(THEMES[theme].sand, .25), s: rnd(5, 11), r: 0, vr: 0, floor: 999, k: 1 }); };
  const confetti = (n = 90) => { const C = ['#e2b23c', '#a3262a', '#f2ead2', '#2f5d8a', '#6e8f3c']; for (let i = 0; i < n; i++) parts.push({ x: rnd(0, W), y: rnd(-160, 60), vx: rnd(-30, 30), vy: rnd(40, 120), g: 30, life: rnd(2, 4.5), col: C[i % 5], s: rnd(5, 9), r: rnd(0, 6), vr: rnd(-6, 6), floor: GY + rnd(0, 40), k: 2 }); };
  function drawParts() { for (const p of parts) { c.globalAlpha = Math.min(1, p.life * 3) * (p.k === 1 ? .6 : 1); c.fillStyle = p.col; if (p.k === 2) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); } else { c.beginPath(); c.arc(p.x, p.y, p.s * (p.k ? 1 : Math.min(1, p.life * 2)), 0, 7); c.fill(); } } c.globalAlpha = 1; }
  const FC = { hit: ['#fff3d6', 30], crit: ['#ffcf3a', 44], block: ['#a9d3ee', 27], miss: ['#e5d9c2', 26], dodge: ['#b7ecd9', 27], fx: ['#e9a3ff', 24], heal: ['#9df06c', 30], sta: ['#7fcaf2', 27], info: ['#f5e7c6', 23], stun: ['#ffe066', 30], ko: ['#ff5a45', 66], dot: ['#ff9b62', 26] };
  function float(a, text, kind = 'info', dy = 0) { const [col, size] = FC[kind] || FC.info; const near = floats.filter(f => f.a === a && f.t < .5).length; floats.push({ a, x: ux(a.x), y: (a.head ? a.head[1] : 250) - 18 + dy - near * 27, text, col, size, t: 0, dur: kind === 'ko' ? 1.9 : kind === 'crit' ? 1.5 : 1.25 }); }
  function drawFloats() { for (const f of floats) { const k = f.t / f.dur, pop = f.t < .16 ? ease.back(f.t / .16) : 1; c.save(); c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; c.translate(clamp(f.x, 90, W - 90), Math.max(88, f.y - ease.out(k) * 44)); c.scale(pop, pop); c.font = `900 ${f.size}px "Arial Black","Trebuchet MS",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(f.text, 0, 0); c.fillStyle = f.col; c.fillText(f.text, 0, 0); c.restore(); } }
  function drawTrails() { for (const a of actors) if (a.trail && a.trail.pts.length > 2) { const q = a.trail.pts; for (let i = 1; i < q.length; i++) { c.globalAlpha = i / q.length * .55; c.fillStyle = a.trail.col; c.beginPath(); c.moveTo(...q[i - 1][0]); c.lineTo(...q[i][0]); c.lineTo(...q[i][1]); c.lineTo(...q[i - 1][1]); c.fill(); } c.globalAlpha = 1; } }
  function drawBubble() {
    if (!bubble || !bubble.a.head) return; const { a, text } = bubble; c.save(); c.font = '700 17px "Trebuchet MS",Verdana,sans-serif'; const words = text.split(' '), L = ['']; for (const w of words) { if (c.measureText(L.at(-1) + w).width > 210 && L.at(-1)) L.push(''); L[L.length - 1] += w + ' '; }
    const w = Math.max(...L.map(l => c.measureText(l.trim()).width)) + 30, h = L.length * 22 + 18, x = clamp(ux(a.x) + a.dir * 70 - w / 2, 64, W - 64 - w), y = Math.max(92, a.head[1] - h - 24), tx = clamp(ux(a.x) + a.dir * 16, x + 20, x + w - 20);
    cel(c, P(p => { p.moveTo(x + 10, y); p.lineTo(x + w - 10, y); p.quadraticCurveTo(x + w, y, x + w, y + 10); p.lineTo(x + w, y + h - 10); p.quadraticCurveTo(x + w, y + h, x + w - 10, y + h); p.lineTo(tx + 12, y + h); p.lineTo(tx - a.dir * 4, y + h + 20); p.lineTo(tx - 10, y + h); p.lineTo(x + 10, y + h); p.quadraticCurveTo(x, y + h, x, y + h - 10); p.lineTo(x, y + 10); p.quadraticCurveTo(x, y, x + 10, y); p.closePath(); }), '#fff8e6', { dx: 0, dy: -4, sh: '#dcc9a0' });
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((l, i) => c.fillText(l.trim(), x + w / 2, y + 20 + i * 22)); c.restore();
  }
  function battle() {
    c.save(); if (shake > 0 && !calm) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .7); arena();
    [...actors].sort((a, b) => (a.pose.rot < -.3 ? 0 : 1) - (b.pose.rot < -.3 ? 0 : 1)).forEach(drawActor); drawTrails(); for (const s of shots) s.draw(c); drawParts(); c.restore();
    if (flash) { c.globalAlpha = Math.max(0, flash.t / flash.d) * flash.a; c.fillStyle = flash.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } drawFloats(); drawBubble();
  }
  const setFlash = (col, d, a = .6) => { if (!calm) flash = { col, t: d, d, a }; };

  /* ---------- Animacje zdarzeń walki ---------- */
  const SW = { over: ['wOver', 'sOver'], thrust: ['wThr', 'sThr'], slash: ['wSla', 'sSla'], cleave: ['wCle', 'sCle'], punch: ['wPun', 'sPun'], butt: ['wBut', 'sBut'] };
  async function move(a, to, kind, snd) {
    const from = a.x, d = Math.abs(to - from); if (d < .05) return; const back = (to - from) * a.dir < 0;
    if (kind === 'jump') { await setPose(a, 'guard', .12); snd('jump'); dust(ux(a.x)); setPose(a, 'jump', .15); await anim(.5, k => { a.x = from + (to - from) * k; a.y = Math.sin(k * PI) * 96; }, ease.lin); a.y = 0; snd('land'); dust(ux(a.x), 12); shake = 3; await setPose(a, 'guard', .08); return setPose(a, a.base, .18); }
    if (kind === 'knock') { a.face = 'hit'; setPose(a, 'hit', .08); dust(ux(a.x), 6); await anim(.14 + d * .018, k => { a.x = from + (to - from) * k; }, ease.out); dust(ux(a.x), 4); a.face = 'neutral'; return setPose(a, a.base, .16); }
    const fast = kind === 'charge' || kind === 'lunge', dur = fast ? .2 + d * .016 : .25 + d * .03, steps = Math.max(1, Math.round(d / (fast ? 9 : 5.5))); let heard = -1; const P0 = { ...POSE[a.base] };
    await anim(dur, (k, raw) => {
      a.x = from + (to - from) * k; const ph = raw * steps * PI * (back ? -1 : 1), s = Math.sin(ph), q = Math.cos(ph), A = fast ? .85 : .55; a.y = Math.abs(s) * (fast ? 7 : 3);
      a.pose = { ...P0, lean: fast ? .38 : back ? -.06 : .14, fh: -s * A, fk: Math.max(0, q) * (fast ? 1.3 : .8), bh: s * A, bk: Math.max(0, -q) * (fast ? 1.3 : .8), fa: P0.fa + s * .25, ba: P0.ba - s * .2 }; a.sway = fast ? .8 : .25;
      const n = Math.floor(raw * steps); if (n !== heard) { heard = n; snd('step'); dust(ux(a.x), fast ? 5 : 2); }
    }, fast ? ease.in : ease.io); a.y = 0; a.sway = 0; if (!fast) await setPose(a, a.base, .1);
  }
  async function swing(a, t, e, snd) {
    const [w, s] = SW[e.anim] || SW.slash, hv = e.heavy, x0 = a.x, lunge = clamp(Math.abs(t.x - a.x) - 10, 0, 5) * a.dir, col = a.gear.weapon && GameData.ALL[a.gear.weapon].met === 'gold' ? '#ffe9a0' : '#ffffff'; a.face = hv ? 'strain' : 'neutral';
    await setPose(a, w, hv ? .34 : e.fast ? .15 : .23, ease.out); if (hv) await wait(.07); snd(hv ? 'whooshHeavy' : 'whoosh'); a.face = 'strain'; a.trail = { pts: [], col }; const d = hv ? .13 : .1; anim(d, k => { a.x = x0 + lunge * k; }); a.sway = .7; await setPose(a, s, d, ease.in);
    const [mx, my] = t.mid || [ux(t.x), 330];
    if (e.res === 'miss' || e.res === 'dodge') { float(t, e.res === 'miss' ? 'PUDŁO!' : 'UNIK!', e.res); if (e.res === 'dodge') { const tx = t.x; setPose(t, 'dodge', .09).then(() => wait(.14)).then(() => setPose(t, t.base, .2)); anim(.3, (k, r) => { t.x = tx - t.dir * Math.sin(r * PI) * 2.4; }, ease.lin).then(() => { t.x = tx; }); } }
    else {
      const cr = e.res === 'crit'; if (e.res === 'block') { snd('block'); spark(mx + t.dir * 26, my, 16, '#ffe6a0', 260); float(t, 'BLOK!', 'block'); setPose(t, 'guard', .06).then(() => wait(.12)).then(() => setPose(t, t.base, .2)); }
      else { snd(cr ? 'crit' : 'hit'); if (e.metal) { snd('clang'); spark(mx, my, 10, '#ffe6a0', 240); } spark(mx, my, cr ? 30 : 13, '#b01c26', cr ? 320 : 200, 700, 5); if (cr) { float(t, 'KRYTYK!', 'crit'); setFlash('#fff6d8', .12, .55); excite = 1; snd('cheer'); } t.face = 'hit'; setPose(t, 'hit', .06).then(() => wait(.16)).then(() => { if (!t.down) { t.face = 'neutral'; return setPose(t, t.base, .22); } }); }
      hitstop = cr ? .06 : hv ? .04 : .02; shake = cr ? 11 : hv ? 7 : 3; excite = Math.max(excite, hv ? .7 : .4);
    }
    wait(.06).then(() => { a.trail = null; }); return { async finish() { await wait(hv ? .14 : .07); a.sway = 0; const x1 = a.x; if (!a.down) { anim(.18, k => { a.x = x1 + (x0 - x1) * k; }); a.face = 'neutral'; await setPose(a, a.base, .2); a.x = x0; } } };
  }
  async function cast(a, t, sp, snd) {
    a.face = 'shout'; a.held = g => { g.save(); g.scale(.9, .9); Rig.item(g, GameData.items.find(i => i.spell === sp)); g.restore(); }; await setPose(a, 'cast', .25, ease.out); await wait(.2); a.held = null;
    const sx = ux(a.x) + a.dir * 60, sy = GY - 130, tx = ux(t.x), ty = GY - 110;
    if (sp === 'fire') { snd('fire'); const o = { x: sx, y: sy, draw(g) { for (const [r, col] of [[22, '#c2401c'], [16, '#ef7d1a'], [9, '#ffe27a']]) { g.fillStyle = col; g.beginPath(); g.arc(this.x, this.y, r + Math.sin(time * 40 + r) * 2, 0, 7); g.fill(); } } }; shots.push(o); await anim(.4, k => { o.x = sx + (tx - sx) * k; o.y = sy + (ty - sy) * k - Math.sin(k * PI) * 40; spark(o.x, o.y, 2, '#ef7d1a', 60, 60, 7); }, ease.in); shots = []; spark(tx, ty, 40, '#ef7d1a', 340, 300, 8); spark(tx, ty, 20, '#ffe27a', 260, 300, 6); shake = 9; setFlash('#ff9a3a', .18, .5); }
    if (sp === 'bolt') { snd('bolt'); const z = []; let y = -10; while (y < ty) { z.push([tx + rnd(-26, 26), y]); y += 38; } z.push([tx, ty + 30]); const o = { draw(g) { for (const [w, col] of [[16, '#7c8cf066'], [8, '#f2e36b'], [3, '#fff']]) line(g, col, w, ...z.flat()); } }; shots.push(o); setFlash('#e8ecff', .25, .85); shake = 12; spark(tx, ty, 26, '#f2e36b', 360); await anim(.32, k => { for (const q of z) q[0] += rnd(-5, 5); }, ease.lin); shots = []; }
    if (sp === 'stone') { snd('stone'); let h = 0; const o = { draw(g) { [[-42, .6], [-20, .9], [4, 1.1], [26, .8], [46, .5]].forEach(([dx, k], i) => cel(g, poly(tx + dx - 15, GY + 8, tx + dx + (i % 2 ? 4 : -4), GY + 8 - 112 * k * h, tx + dx + 15, GY + 8), '#9a7b55', { dx: 5 })); } }; shots.push(o); shake = 10; dust(tx, 20); await anim(.16, k => { h = k; }, ease.out); spark(tx, GY - 30, 18, '#9a7b55', 260, 700, 7); wait(.35).then(() => anim(.2, k => { h = 1 - k; })).then(() => { shots = shots.filter(s => s !== o); }); await wait(.12); }
    if (sp === 'curse') { snd('curse'); let k0 = 0; const o = { draw(g) { for (let i = 0; i < 14; i++) { const q = i * .45 + time * 7, r = 70 * (1 - k0) + 12; g.fillStyle = i % 2 ? '#8b5cc0' : '#4d2a78'; g.beginPath(); g.arc(tx + Math.cos(q) * r, ty - 10 + Math.sin(q) * r * .8, 8 - i * .3, 0, 7); g.fill(); } } }; shots.push(o); await anim(.6, k => { k0 = k; }); shots = []; setFlash('#5a2f8a', .2, .35); }
    a.face = 'neutral'; setPose(a, a.base, .25);
  }
  async function drink(a, col, snd) { const it = { kind: 'heal', col }; a.held = g => { g.save(); g.scale(.85, .85); Rig.item(g, it); g.restore(); }; snd('gulp'); await setPose(a, 'drink', .22); await wait(.28); a.held = null; for (let i = 0; i < 12; i++) parts.push({ x: ux(a.x) + rnd(-36, 36), y: GY - rnd(20, 130), vx: 0, vy: rnd(-90, -40), g: 0, life: rnd(.5, 1), col, s: rnd(3, 6), r: 0, vr: 0, floor: 999, k: 0 }); await setPose(a, a.base, .2); }
  async function ko(a, v, snd) {
    a.down = true; a.stun = 0; a.face = 'ko'; hitstop = .06; shake = 9; excite = 1; snd('cheer'); float(a, 'KO!', 'ko', -14); await setPose(a, 'knee', .28); await wait(.16); await setPose(a, 'ko', .34, ease.in); snd('land'); dust(ux(a.x) - a.dir * 60, 24); shake = 7; if (v) { v.face = 'win'; v.base = 'win'; setPose(v, 'win', .3); } confetti(calm ? 30 : 110); await wait(.75);
  }

  /* ---------- Pozostałe sceny ---------- */
  function wall(g, col, h = H) { g.fillStyle = col; g.fillRect(0, 0, W, h); g.strokeStyle = tint(col, -.22); g.lineWidth = 2; for (let y = 0, r = 0; y < h; y += 40, r++) for (let x = -(r % 2) * 46; x < W; x += 92) { g.strokeRect(x, y, 92, 40); if ((x * 7 + y * 3) % 5 === 0) { g.fillStyle = tint(col, (x + y) % 3 ? .06 : -.07); g.fillRect(x + 2, y + 2, 88, 36); } } }
  const ped = g => { cel(g, P(q => q.ellipse(0, 12, 96, 20, 0, 0, 7)), '#a58a66', { dx: 0, dy: -5 }); cel(g, P(q => q.rect(-80, 14, 160, 46)), '#8d7454', { dx: 24, dy: 0 }); cel(g, P(q => q.ellipse(0, 8, 84, 15, 0, 0, 7)), '#cdb186', { dx: 0, dy: -3 }); };
  function room(kind) { return g => {
    const col = { weapon: '#4d3a33', armor: '#46423f', alchemy: '#38404a', tavern: '#553c2a', sheet: '#4a4038', create: '#54443a' }[kind] || '#4a4038'; wall(g, col); g.fillStyle = '#2d201a'; g.fillRect(0, 560, W, 120); for (let x = -40; x < W; x += 96) line(g, '#1a110e', 2.5, x + 30, 560, x, 680); line(g, INK, 4, 0, 560, W, 560);
    if (kind === 'weapon') { cel(g, P(q => { q.moveTo(8, 560); q.lineTo(8, 420); q.quadraticCurveTo(60, 380, 112, 420); q.lineTo(112, 560); q.closePath(); }), '#6e5a4d'); cel(g, P(q => { q.moveTo(26, 556); q.lineTo(26, 470); q.quadraticCurveTo(60, 430, 94, 470); q.lineTo(94, 556); q.closePath(); }), '#ef7d1a', { sh: '#8a2415', dx: 4, dy: 20 }); [['w_kat', 52], ['w_wielki', 100]].forEach(([id, y], i) => at(g, 80, 120 + i * 60, -.15 + i * .3, () => Rig.weapon(g, GameData.ALL[id]))); }
    if (kind === 'armor') { [['s_scutum', 62, 180], ['s_slonce', 62, 300], ['s_parma', 268, 160]].forEach(([id, x, y]) => at(g, x - 32, y - 32, 0, () => Rig.icon(g, GameData.ALL[id], { tunic: 0, trim: 0, skin: 0, frame: 1 }, 74))); }
    if (kind === 'alchemy') { for (const y of [150, 250]) { cel(g, P(q => q.rect(12, y + 26, 300, 10)), '#7a4b28', { dy: -2 }); GameData.items.slice(y > 200 ? 4 : 0, y > 200 ? 9 : 4).forEach((it, i) => at(g, 44 + i * 60, y + 4, 0, () => Rig.item(g, it))); } }
    if (kind === 'tavern') {
      cel(g, P(q => q.rect(20, 120, 320, 12)), '#7a4b28', { dy: -2 }); for (let i = 0; i < 6; i++) at(g, 52 + i * 50, 98, 0, () => { cel(g, P(q => { q.moveTo(-12, 20); q.quadraticCurveTo(-20, -4, -7, -12); q.lineTo(-7, -20); q.lineTo(7, -20); q.lineTo(7, -12); q.quadraticCurveTo(20, -4, 12, 20); q.closePath(); }), ['#b8562b', '#8a5a30', '#6b4a60'][i % 3]); });
      /* karczmarka */ at(g, 176, 520, 0, () => { g.scale(1.35, 1.35); Rig.draw(g, { frame: 0, skin: 1, hair: 7, hairCol: 4, beard: 0, brow: 0, paint: 0, tunic: 2, trim: 1 }, {}, { ...POSE.stand, ba: 1.1, be: .9 }, { t: 0, face: 'win' }); }); cel(g, P(q => q.rect(-10, 470, 372, 110)), '#7a4b28', { dx: 0, dy: 8 }); cel(g, P(q => q.rect(-10, 456, 384, 18)), '#9a6338', { dx: 0, dy: -4 }); for (const x of [60, 290]) at(g, x, 438, 0, () => { cel(g, P(q => q.roundRect(-13, -16, 26, 34, 3)), '#a5713a'); cel(g, P(q => q.ellipse(0, -17, 15, 6, 0, 0, 7)), '#f5ead0', { lw: 2 }); });
    }
  }; }
  function dollScene(kind, X, Y, S) { bg(kind, room(kind)); if (!doll) return; c.save(); c.translate(X, Y); c.save(); c.scale(S * .9, S * .9); ped(c); c.restore(); c.scale(S, S); doll.pose = mix(doll.pose, POSE[doll.want || 'stand'], .12); Rig.draw(c, doll.look, doll.gear, doll.pose, { t: time, face: doll.face || 'neutral', blink: time % 4.1 < .12 }); c.restore(); drawParts(); }
  function town() {
    bg('town', g => {
      ['#4f86ad', '#78a9bf', '#a9cac6', '#f0d6a0', '#f3bd78'].forEach((s, i) => { g.fillStyle = s; g.fillRect(0, i * 52, W, H); }); cel(g, circ(820, 232, 44), '#fbe3a0', { dx: -5, dy: -5, sh: '#f3c46c' });
      g.fillStyle = '#a6876f'; g.fill(P(q => { q.moveTo(0, 300); q.lineTo(120, 226); q.lineTo(230, 282); q.lineTo(360, 200); q.lineTo(520, 290); q.lineTo(700, 236); q.lineTo(1024, 300); q.lineTo(1024, 420); q.lineTo(0, 420); q.closePath(); }));
      g.fillStyle = '#d9b374'; g.fillRect(0, 380, W, 300); for (let y = 400, r = 0; y < 680; y += 26 + r * 3, r++) for (let x = -(r % 2) * 50; x < W; x += 100) { cel(g, P(q => q.roundRect(x + 3, y, 94, 22 + r * 3, 7)), (x + r) % 3 ? '#cda467' : '#c79b5c', { lw: 1.6, dx: 0, dy: -2, sh: '#ab7f45' }); }
      /* arena w tle */
      cel(g, P(q => { q.moveTo(300, 400); q.lineTo(310, 176); q.quadraticCurveTo(512, 140, 714, 176); q.lineTo(724, 400); q.closePath(); }), '#dcbb87', { dx: 12, dy: 3, lw: 3.4 });
      for (let r = 0; r < 3; r++) { for (let i = 0; i < 9; i++) { const x = 326 + i * 42, y = 190 + r * 70 - Math.sin((i + .5) / 9 * PI) * 12; if (r === 2 && i === 4) continue; cel(g, P(q => { q.moveTo(x, y + 48); q.lineTo(x, y + 16); q.arc(x + 14, y + 16, 14, PI, 0); q.lineTo(x + 28, y + 48); q.closePath(); }), '#5a372d', { dx: -4, dy: 4, lw: 2.2 }); } g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(306, 248 + r * 70); g.quadraticCurveTo(512, 224 + r * 70, 718, 248 + r * 70); g.stroke(); }
      cel(g, P(q => { q.moveTo(470, 400); q.lineTo(470, 340); q.quadraticCurveTo(512, 292, 554, 340); q.lineTo(554, 400); q.closePath(); }), '#2b1b18', { lw: 4, dx: 0, dy: 0 }); for (let x = 480; x < 552; x += 14) line(g, '#77706c', 3.5, x, 330, x, 400);
      for (const x of [340, 430, 594, 684]) { line(g, INK, 4, x, 168, x, 110); cel(g, P(q => { q.moveTo(x, 112); q.lineTo(x + 34, 118); q.lineTo(x + 26, 128); q.lineTo(x + 34, 140); q.lineTo(x, 138); q.closePath(); }), '#a3262a', { lw: 2.4 }); }
      /* domy */
      const house = (x, y, w, h, col, roof, sign) => { cel(g, P(q => q.rect(x, y, w, h)), col, { dx: 8, dy: 0, lw: 3 }); cel(g, P(q => { q.moveTo(x - 14, y + 4); q.lineTo(x + w * .18, y - 44); q.lineTo(x + w * .82, y - 44); q.lineTo(x + w + 14, y + 4); q.closePath(); }), roof, { lw: 3, in: k => { for (let i = 0; i < w / 15 + 3; i++) line(k, tint(roof, -.3), 2, x - 14 + i * 15, y + 4, x + w * .18 + i * 9.4, y - 44); } }); cel(g, P(q => { q.moveTo(x + w / 2 - 24, y + h); q.lineTo(x + w / 2 - 24, y + h - 60); q.quadraticCurveTo(x + w / 2, y + h - 84, x + w / 2 + 24, y + h - 60); q.lineTo(x + w / 2 + 24, y + h); q.closePath(); }), '#4a2a1c', { lw: 3 }); for (const d of [-1, 1]) cel(g, P(q => q.rect(x + w / 2 + d * w * .34 - 11, y + 24, 22, 26)), '#f2c661', { lw: 2.6, sh: '#a3672c', dx: 3 }); at(g, x + w / 2, y + 22, 0, () => { cel(g, P(q => q.roundRect(-30, -28, 60, 42, 6)), '#8a5a30', { lw: 2.8 }); sign(); }); };
      house(36, 250, 190, 170, '#c98e5e', '#a5432c', () => { at(g, -14, 2, -.7, () => { g.scale(.42, .42); Rig.weapon(g, GameData.ALL.w_gladius2); }); at(g, 14, 2, -2.44, () => { g.scale(.42, .42); Rig.weapon(g, GameData.ALL.w_siekiera); }); });
      house(798, 250, 190, 170, '#b9a184', '#4f6d84', () => at(g, 0, -8, 0, () => { g.scale(.42, .42); Rig.icon(g, GameData.ALL.s_slonce, { tunic: 0, trim: 0, skin: 0, frame: 1 }, 0.001); at(g, 0, 0, 0, () => { const it = GameData.ALL.s_slonce; cel(g, circ(0, 0, 30), Rig.MET[it.met]); cel(g, circ(0, 0, 18), '#a3262a'); cel(g, circ(0, 0, 7), '#eab93a'); }); }));
      house(-26, 432, 200, 176, '#8a78a0', '#4a3a68', () => at(g, 0, -6, 0, () => { g.scale(.95, .95); Rig.item(g, GameData.ALL.p_zuk); }));
      house(850, 432, 200, 176, '#c7a067', '#7d4b2a', () => { cel(g, P(q => q.roundRect(-12, -20, 20, 26, 3)), '#a5713a', { lw: 2.2 }); cel(g, P(q => q.ellipse(-2, -20, 12, 5, 0, 0, 7)), '#f5ead0', { lw: 2 }); line(g, INK, 3, 9, -14, 15, -10, 15, -2, 9, 1); });
      /* fontanna z kozą: pamiątka długu */
      cel(g, P(q => q.ellipse(300, 560, 92, 26, 0, 0, 7)), '#a89a88', { dx: 0, dy: -5, lw: 3 }); cel(g, P(q => q.ellipse(300, 554, 76, 18, 0, 0, 7)), '#6fb0c0', { dx: 0, dy: 4, lw: 2.4 }); cel(g, P(q => q.rect(276, 500, 48, 54)), '#c2b39c', { lw: 2.6 });
      at(g, 300, 498, 0, () => { const s = '#d9cdb8'; for (const x of [-22, -12, 12, 21]) cel(g, P(q => q.rect(x - 3, -22, 7, 23)), s, { lw: 2.2 }); cel(g, P(q => q.ellipse(0, -32, 30, 15, 0, 0, 7)), s); cel(g, poly(20, -36, 30, -62, 42, -56, 34, -28), s, { lw: 2.4 }); cel(g, P(q => q.ellipse(42, -60, 13, 8, .35, 0, 7)), s, { lw: 2.4 }); line(g, INK, 4, 34, -66, 24, -80); line(g, INK, 4, 39, -68, 33, -84); line(g, INK, 2.6, 46, -51, 45, -42); g.fillStyle = INK; g.fill(circ(44, -62, 1.8)); });
    });
    if (doll) { const x = 714, y = 600; c.save(); c.fillStyle = 'rgba(50,25,10,.3)'; c.beginPath(); c.ellipse(x, y + 4, 52, 10, 0, 0, 7); c.fill(); c.translate(x, y); Rig.draw(c, doll.look, doll.gear, POSE.stand, { t: time, blink: time % 4.1 < .12 }); c.restore(); }
  }
  const SC = {
    title() { battle(); c.fillStyle = 'rgba(28,12,8,.34)'; c.fillRect(0, 0, W, 232); c.fillRect(0, 478, W, 202); }, battle, town,
    create: () => dollScene('create', 170, 420, 1.35), weapon: () => dollScene('weapon', 176, 440, 1.28), armor: () => dollScene('armor', 176, 440, 1.28), alchemy: () => dollScene('alchemy', 176, 560, 1.05), sheet: () => dollScene('sheet', 176, 440, 1.28), tavern() { bg('tavern', room('tavern')); drawParts(); }
  };
  return {
    init, resize, anim, wait, ease, actor, setPose, move, swing, cast, drink, ko, float, spark, dust, confetti, ux, GY,
    scene(s, o = {}) { scene = s; if ('theme' in o) theme = o.theme; if ('pit' in o) pit = !!o.pit; if (s !== 'battle' && s !== 'title') { parts = []; floats = []; shots = []; bubble = null; actors = []; } },
    setDoll(look, gear, want, face) { doll = { look, gear, want, face, pose: doll ? doll.pose : { ...POSE.stand } }; },
    setActors(a) { actors = a; parts = []; floats = []; shots = []; bubble = null; hitstop = 0; }, say(a, text, t = 2.2) { bubble = { a, text, t }; }, hush() { bubble = null; },
    cheer(v) { excite = Math.max(excite, v); }, shake(v) { shake = Math.max(shake, v); }, set speed(v) { speed = v; }, get speed() { return speed; },
    reset() { const t = tweens; tweens = []; t.forEach(w => w.res()); }, get actors() { return actors; }
  };
})();
