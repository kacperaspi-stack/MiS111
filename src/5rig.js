/* ===================== Renderer, część 1: lalka z warstw (paper-doll) ===================== */
const Rig = (() => {
  const { ALL, LOOK } = GameData, INK = '#1c1210', PI = Math.PI;
  const MET = { rust: '#9a6a48', iron: '#8b9096', steel: '#c3ccd4', bronze: '#c98a3c', gold: '#eab93a', dark: '#575a6b', wood: '#8a5a30', leather: '#8b5630', cloth: '#b5aa90' };
  const hexCache = {};
  function tint(hex, k) { const id = hex + k; if (hexCache[id]) return hexCache[id]; const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return hexCache[id] = '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  const P = f => { const p = new Path2D(); f(p); return p; };
  const poly = (...a) => P(p => { for (let i = 0; i < a.length; i += 2) i ? p.lineTo(a[i], a[i + 1]) : p.moveTo(a[0], a[1]); p.closePath(); });
  const circ = (x, y, r, ry = r, rot = 0) => P(p => p.ellipse(x, y, r, ry, rot, 0, PI * 2));
  /* Płaskie cieniowanie: cień pod spodem, jasna kopia kształtu przesunięta do światła, gruby tusz. */
  function cel(c, p, col, o = {}) {
    const dx = o.dx ?? 3.5, dy = o.dy ?? -2.5;
    c.save(); c.clip(p); c.fillStyle = o.sh || tint(col, -.3); c.fill(p); c.translate(dx, dy); c.fillStyle = col; c.fill(p); if (o.in) { c.translate(-dx, -dy); o.in(c); } c.restore();
    c.lineWidth = o.lw ?? 2.6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(p);
  }
  const line = (c, col, w, ...a) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < a.length; i += 2) i ? c.lineTo(a[i], a[i + 1]) : c.moveTo(a[0], a[1]); c.stroke(); };
  const capsule = (x1, y1, x2, y2, w1, w2) => { const a = Math.atan2(y2 - y1, x2 - x1); return P(p => { p.arc(x1, y1, w1, a + PI / 2, a - PI / 2); p.arc(x2, y2, w2, a - PI / 2, a + PI / 2); p.closePath(); }); };
  const at = (c, x, y, r, f) => { c.save(); c.translate(x, y); c.rotate(r); f(); c.restore(); };
  const pol = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];

  /* ---------- Broń: rysowana wzdłuż osi +x, dłoń w punkcie 0 ---------- */
  function weapon(c, it) {
    const m = MET[it.met] || MET.iron, L = it.len, wood = '#7a4b28';
    const grip = (a, b, r = 3.6) => { cel(c, P(p => p.roundRect(a, -r, b - a, r * 2, 2)), '#5d3520'); for (let x = a + 4; x < b - 2; x += 5) line(c, '#2f1a10', 1.2, x, -r, x + 2, r); };
    const shaft = (a, b, r = 3.2) => cel(c, P(p => p.roundRect(a, -r, b - a, r * 2, 2)), wood, { dx: 0, dy: -1.6 });
    const blade = (a, w, tip) => { cel(c, P(p => { p.moveTo(a, -w); p.lineTo(L - tip, -w * .92); p.lineTo(L, 0); p.lineTo(L - tip, w * .92); p.lineTo(a, w); p.closePath(); }), m, { dx: 0, dy: -w, sh: tint(m, -.25) }); line(c, tint(m, -.45), 1.3, a + 4, 0, L - tip - 2, 0); line(c, tint(m, .6), 1.4, a + 4, -w * .5, L - tip - 4, -w * .5); };
    const guard = (x, h, col = '#b07b2c') => cel(c, P(p => p.roundRect(x - 3, -h, 6, h * 2, 3)), col, { dx: 1, dy: -2 });
    const pom = (x, r = 4.5) => cel(c, circ(x, 0, r), it.met === 'gold' ? '#c2282d' : '#b07b2c', { dx: 1, dy: -1 });
    if (it.cls === 'dagger') { grip(-7, 7, 3); pom(-9, 3.6); blade(8, it.met === 'rust' ? 4.5 : 4, 13); guard(8, 7); }
    else if (it.cls === 'short') { grip(-8, 8); pom(-11, 5); blade(10, 6, 14); guard(10, 9); }
    else if (it.cls === 'broad') { grip(-9, 9); pom(-12); blade(11, 6, 16); guard(11, 13); if (it.met === 'gold') cel(c, circ(11, 0, 4), '#3f8fc4', { lw: 1.8 }); }
    else if (it.cls === 'great') { grip(-24, 12, 4); pom(-27, 6); blade(14, 8.5, 22); guard(14, 19, it.met === 'gold' ? '#eab93a' : '#6e6a66'); if (it.met === 'rust') { line(c, INK, 1.6, 50, -8, 54, -3); line(c, INK, 1.6, 74, 8, 71, 3); } if (it.met === 'gold') { cel(c, poly(17, -8, 30, -15, 27, -6), m, { lw: 2 }); cel(c, poly(17, 8, 30, 15, 27, 6), m, { lw: 2 }); } }
    else if (it.cls === 'axe') {
      const two = it.hands === 2; shaft(two ? -28 : -12, L - 2); const x = L - 14, h = it.big === 2 ? 27 : it.big ? 23 : 17, hd = s => P(p => { p.moveTo(x - 6, s * 3); p.quadraticCurveTo(x - 4, s * h * .6, x - 14, s * h); p.quadraticCurveTo(x + 4, s * (h + 9), x + 18, s * h); p.quadraticCurveTo(x + 8, s * h * .5, x + 8, s * 3); p.closePath(); });
      if (it.big) cel(c, hd(-1), m, { sh: tint(m, -.35) }); cel(c, hd(1), m, { dy: -4 }); line(c, tint(m, .65), 2, x - 9, h, x + 4, h + 3, x + 14, h); cel(c, P(p => p.roundRect(x - 8, -5, 18, 10, 2)), tint(m, -.3), { lw: 2 });
    }
    else if (it.cls === 'mace') {
      shaft(-11, L - 12, 3.4); const x = L - 9;
      if (it.met === 'wood') { cel(c, P(p => { p.moveTo(16, -4); p.quadraticCurveTo(L - 12, -14, L, -9); p.quadraticCurveTo(L + 7, 0, L, 9); p.quadraticCurveTo(L - 12, 14, 16, 4); p.closePath(); }), m); cel(c, circ(L - 12, -3, 4, 3), tint(m, -.35), { lw: 1.6 }); line(c, tint(m, -.4), 1.4, 24, 2, L - 20, 5); }
      else if (it.spikes) { for (let i = 0; i < 10; i++) at(c, x, 0, i * PI / 5, () => cel(c, poly(11, -4, 23, 0, 11, 4), '#d8dbe2', { lw: 1.8 })); cel(c, circ(x, 0, 13), m); cel(c, circ(x + 2, -2, 3.4), '#d8dbe2', { lw: 1.6 }); }
      else { for (const s of [-1, 1]) cel(c, P(p => { p.moveTo(x - 12, 0); p.lineTo(x - 7, s * 14); p.lineTo(x + 7, s * 14); p.lineTo(x + 12, 0); p.closePath(); }), m); cel(c, P(p => p.roundRect(x - 12, -4, 25, 8, 3)), tint(m, .2), { lw: 2 }); }
    }
    else if (it.cls === 'maul') {
      shaft(-28, L - 12, 3.8); const x = L - 10, w = it.big ? 15 : 13, h = it.big ? 25 : 21; cel(c, P(p => p.roundRect(x - w, -h, w * 2, h * 2, 4)), m, { dx: 4 });
      for (const s of [-1, 1]) cel(c, P(p => p.roundRect(x - w - 2, s * h - 5, w * 2 + 4, 10, 2)), it.met === 'wood' ? MET.iron : MET.gold, { lw: 2.2 }); if (it.big) cel(c, circ(x, 0, 6), '#c2282d', { lw: 2 });
    }
    else if (it.cls === 'spear') {
      shaft(-38, L - 20, 3); const x = L - 20;
      if (it.tri) { cel(c, P(p => { for (const y of [-13, 0, 13]) { const e = y ? L - 2 : L + 5; p.moveTo(x + 4, y - 2.6); p.lineTo(e - 9, y - 2.6); p.lineTo(e - 10, y - 6); p.lineTo(e, y); p.lineTo(e - 10, y + 6); p.lineTo(e - 9, y + 2.6); p.lineTo(x + 4, y + 2.6); p.closePath(); } p.rect(x - 1, -15.6, 6, 31.2); }), m, { dx: 0, dy: -2, lw: 2.2 }); }
      else { if (it.wing) for (const s of [-1, 1]) cel(c, poly(x + 1, s * 3, x - 4, s * 17, x + 11, s * 6), m, { lw: 2.2 }); cel(c, P(p => { p.moveTo(x, -3.5); p.quadraticCurveTo(x + 7, -9, L, 0); p.quadraticCurveTo(x + 7, 9, x, 3.5); p.closePath(); }), m, { dx: 0, dy: -4 }); cel(c, P(p => p.rect(x - 5, -4, 6, 8)), '#a3262a', { lw: 2 }); }
    }
  }
  /* ---------- Tarcza: środek w 0,0, widok z przodu lekko z boku ---------- */
  function shield(c, it, look) {
    const m = MET[it.met], col = LOOK.tunic[look.tunic], tr = LOOK.trim[look.trim];
    if (it.art === 'lid') { cel(c, circ(0, 0, 21, 24), m, { in: k => { for (const x of [-12, -4, 4, 12]) line(k, tint(m, -.4), 1.6, x, -26, x, 26); } }); cel(c, P(p => p.roundRect(-18, -4, 36, 8, 2)), tint(m, .15), { lw: 2 }); }
    else if (it.art === 'parma') { cel(c, circ(0, 0, 20, 24), m); c.lineWidth = 2; c.strokeStyle = tint(m, -.4); c.stroke(circ(0, 0, 14, 17)); cel(c, circ(0, 0, 6, 7), tint(m, .3), { lw: 2 }); }
    else if (it.art === 'hoplon') { cel(c, circ(0, 0, 27, 32), m); c.save(); c.clip(circ(0, 0, 27, 32)); c.fillStyle = col; c.fill(circ(0, 0, 21, 26)); for (let i = 0; i < 10; i++) at(c, 0, 0, i * PI / 5, () => { c.fillStyle = tr; c.fill(poly(9, -4, 21, 0, 9, 4)); }); c.restore(); c.lineWidth = 1.8; c.stroke(circ(0, 0, 21, 26)); cel(c, circ(0, 0, 8, 9.5), tr, { lw: 2 }); }
    else if (it.art === 'scutum') { const b = P(p => { p.moveTo(-18, -40); p.quadraticCurveTo(0, -46, 20, -40); p.quadraticCurveTo(26, 0, 20, 42); p.quadraticCurveTo(0, 48, -18, 42); p.quadraticCurveTo(-22, 0, -18, -40); p.closePath(); }); cel(c, b, col, { dx: 6, in: k => { for (const a of [.75, -.75, PI - .75, PI + .75]) at(k, 1, 0, a, () => { k.fillStyle = tr; k.fill(poly(8, -2, 34, -4, 44, 0, 34, 4, 8, 2)); }); } }); c.lineWidth = 3.5; c.strokeStyle = tr; c.save(); c.scale(.88, .9); c.stroke(b); c.restore(); cel(c, circ(1, 0, 9), MET.steel, { lw: 2.2 }); }
    else { const b = P(p => { p.moveTo(-23, -48); p.lineTo(23, -48); p.lineTo(25, 30); p.lineTo(1, 50); p.lineTo(-24, 30); p.closePath(); }); cel(c, b, m, { dx: 6, in: k => { k.fillStyle = tint(m, -.35); for (const y of [-26, 2, 26]) k.fillRect(-30, y, 60, 3); } }); for (const [x, y] of [[-17, -41], [18, -41], [-17, -12], [18, -12], [-17, 16], [18, 16], [1, 42]]) cel(c, circ(x, y, 3.2), tint(m, .45), { lw: 1.6, dx: 1 }); cel(c, poly(-9, -20, 11, -20, 1, 14), tr, { lw: 2.2 }); }
  }
  /* ---------- Głowa z twarzą ---------- */
  function hairBack(c, L) { const h = L.hair, col = LOOK.hairCol[L.hairCol];
    if (h === 3) cel(c, P(p => { p.moveTo(8, -24); p.quadraticCurveTo(-30, -30, -27, 6); p.quadraticCurveTo(-27, 26, -32, 36); p.quadraticCurveTo(-14, 40, -5, 26); p.lineTo(-2, 0); p.closePath(); }), col);
    if (h === 4) cel(c, P(p => { p.moveTo(-16, -16); p.quadraticCurveTo(-42, -20, -37, 12); p.quadraticCurveTo(-36, 24, -42, 32); p.quadraticCurveTo(-25, 30, -25, 8); p.quadraticCurveTo(-25, -4, -14, -4); p.closePath(); }), col);
    if (h === 7) cel(c, circ(-9, -30, 9), col); }
  function hairTop(c, L) { const h = L.hair, col = LOOK.hairCol[L.hairCol];
    const cap = P(p => { p.moveTo(19, -12); p.quadraticCurveTo(16, -28, -3, -27); p.quadraticCurveTo(-25, -25, -22, 2); p.lineTo(-13, 4); p.quadraticCurveTo(-13, -8, -6, -12); p.quadraticCurveTo(6, -9, 19, -12); p.closePath(); });
    if ([1, 3, 4, 7].includes(h)) { cel(c, cap, col); line(c, tint(col, .3), 1.5, 9, -22, -4, -22, -13, -16); }
    if (h === 2) cel(c, P(p => { p.moveTo(18, -14); [[20, -32], [11, -26], [8, -42], [-1, -31], [-9, -43], [-13, -28], [-25, -33], [-21, -18], [-32, -15], [-20, -4]].forEach(q => p.lineTo(...q)); p.quadraticCurveTo(-14, -20, 18, -14); p.closePath(); }), col);
    if (h === 5) { [[-20, 4, 7], [-22, -7, 8], [-17, -18, 9], [-6, -25, 9], [6, -25, 8.5], [15, -18, 7]].forEach(([x, y, r]) => cel(c, circ(x, y, r), col, { lw: 2.2 })); c.fillStyle = col; c.fill(circ(-5, -17, 12, 7)); }
    if (h === 6) cel(c, P(p => { p.moveTo(21, -9); p.quadraticCurveTo(20, -30, -2, -29); p.quadraticCurveTo(-27, -27, -24, 4); p.lineTo(-10, 4); p.lineTo(-9, -8); p.closePath(); }), col); }
  function head(c, L, face, gear, blink) {
    const sk = LOOK.skin[L.skin], hc = LOOK.hairCol[L.hairCol], h = ALL[gear.helmet], full = h && h.art !== 'laurel', closed = h && (h.art === 'mask' || h.art === 'murm');
    if (!full || L.hair === 3 || L.hair === 4) hairBack(c, full && L.hair === 7 ? { ...L, hair: 0 } : L);
    cel(c, P(p => { p.moveTo(-20, -4); p.bezierCurveTo(-21, -28, 20, -30, 21, -6); p.lineTo(21, 8); p.quadraticCurveTo(21, 22, 9, 24); p.quadraticCurveTo(-8, 24, -13, 12); p.quadraticCurveTo(-20, 8, -20, -4); p.closePath(); }), sk);
    cel(c, circ(-10, 2, 5, 6.5), sk, { lw: 2 }); line(c, tint(sk, -.35), 1.4, -11, 0, -9, 4);
    /* malunki pod oczami i brwiami */
    if (L.paint === 1) { line(c, '#a3262a', 3, 14, 7, 19, 9); line(c, '#a3262a', 3, 0, 7, 8, 9); line(c, '#a3262a', 3, 1, 12, 7, 13); }
    if (L.paint === 3) { c.fillStyle = '#a3262acc'; c.fill(circ(6, 12, 6, 5)); for (let i = 0; i < 4; i++) line(c, '#a3262acc', 3, 3 + i * 3.4, 9, 2 + i * 4, -1 + Math.abs(i - 1.5)); }
    if (L.paint === 5) [[0, 9], [5, 11], [10, 10], [17, 10]].forEach(([x, y]) => { c.fillStyle = '#e8e2d0'; c.fill(circ(x, y, 1.7)); });
    /* oczy */
    const ko = face === 'ko', hit = face === 'hit', win = face === 'win', strain = face === 'strain';
    for (const [x, r] of [[4, 5.6], [16, 4.8]]) {
      if (ko) { line(c, INK, 2.4, x - 4, -7, x + 4, 1); line(c, INK, 2.4, x + 4, -7, x - 4, 1); }
      else if (hit) { line(c, INK, 2.4, x - 4, -6, x + 3, -3, x - 4, 0); }
      else if (win || blink) line(c, INK, 2.4, x - 4, -2, x, win ? -6 : -1, x + 4, -2);
      else { const e = circ(x, -3, r, strain ? 4.2 : 6); c.fillStyle = '#fffaf0'; c.fill(e); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(e); c.fillStyle = INK; c.fill(circ(x + 1.8, -2.5, 2.3, 2.8)); }
    }
    if (L.paint === 2) { line(c, '#8f3b33', 2.6, 1, -14, 5, -2, 4, 9); line(c, '#e9b8a0', 1, 2, -14, 6, -2, 5, 9); }
    if (L.paint === 4) { line(c, INK, 2.4, -19, -12, 20, -7); cel(c, P(p => p.roundRect(-3, -11, 14, 14, 5)), '#33282a', { lw: 1.8 }); }
    /* brwi */
    const b = L.brow, lift = win ? -4 : hit ? 1 : 0, w = b === 2 ? 5 : 3.2, bc = L.hair === 0 && !L.beard ? tint(hc, -.1) : hc, an = (b === 1 || strain || hit) ? 3 : b === 3 ? -3 : 0;
    line(c, bc, w, -2, -12 - an * .6 + lift, 9, -11 + an * .8 + lift); line(c, bc, w, 13, -11 + an * .8 + lift, 20, -12 - an * .5 + lift);
    /* zarost */
    const B = L.beard;
    if (B === 1) { c.fillStyle = hc + '66'; c.fill(P(p => { p.moveTo(-11, 9); p.quadraticCurveTo(6, 8, 20, 9); p.quadraticCurveTo(20, 22, 9, 23); p.quadraticCurveTo(-6, 23, -11, 9); p.closePath(); })); }
    if (B >= 4) cel(c, P(p => { p.moveTo(-14, 2); p.quadraticCurveTo(-2, 11, 8, 10); p.quadraticCurveTo(16, 8, 22, 10); p.quadraticCurveTo(25, 30, 10, B === 5 ? 34 : 38); p.quadraticCurveTo(-12, 34, -14, 2); p.closePath(); }), hc);
    if (B === 5) [0, 1, 2].forEach(i => cel(c, circ(12 + i, 36 + i * 8, 5.5 - i), i === 1 ? LOOK.trim[L.trim] : hc, { lw: 2 }));
    /* usta */
    if (ko) { c.fillStyle = '#5a1a18'; c.fill(circ(11, 16, 5, 3)); line(c, '#e27b82', 4, 13, 17, 18, 21); }
    else if (hit || face === 'shout') { const m = circ(12, 15, 6, face === 'shout' ? 7 : 4.5); c.fillStyle = '#5a1a18'; c.fill(m); c.fillStyle = '#fff6e6'; c.fillRect(8, 11, 8, 2.6); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(m); }
    else if (strain) { const m = P(p => p.roundRect(5, 11, 13, 6, 2)); c.fillStyle = '#fff6e6'; c.fill(m); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(m); line(c, INK, 1.2, 5, 14, 18, 14); line(c, INK, 1, 9, 11, 9, 17); line(c, INK, 1, 13.5, 11, 13.5, 17); }
    else if (win) { const m = P(p => { p.moveTo(3, 10); p.quadraticCurveTo(12, 12, 20, 9); p.quadraticCurveTo(18, 21, 11, 21); p.quadraticCurveTo(4, 20, 3, 10); p.closePath(); }); c.fillStyle = '#fff6e6'; c.fill(m); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(m); }
    else line(c, INK, 2.2, 6, 15, 12, 16, 17, 14);
    /* nos */
    cel(c, P(p => { p.moveTo(10, -3); p.quadraticCurveTo(17, 2, 18, 6); p.quadraticCurveTo(14, 11, 8, 7); }), sk, { lw: 2, dx: 1.5, dy: -1 });
    if (B === 2 || B === 4) cel(c, P(p => { p.moveTo(11, 9); p.quadraticCurveTo(0, 7, -3, 14); p.quadraticCurveTo(6, 16, 11, 12); p.quadraticCurveTo(18, 16, 24, 12); p.quadraticCurveTo(20, 7, 11, 9); p.closePath(); }), B === 4 ? tint(hc, .12) : hc, { lw: 2 });
    if (B === 3) cel(c, P(p => { p.moveTo(6, 19); p.quadraticCurveTo(12, 17, 17, 19); p.quadraticCurveTo(17, 33, 13, 36); p.quadraticCurveTo(6, 30, 6, 19); p.closePath(); }), hc, { lw: 2 });
    if (!full) hairTop(c, L);
    if (h) helmet(c, h, L);
  }
  function helmet(c, it, L) {
    const m = MET[it.met], col = LOOK.tunic[L.tunic], tr = LOOK.trim[L.trim];
    const dome = (lo = -8) => P(p => { p.moveTo(23, lo); p.bezierCurveTo(23, -36, -25, -36, -24, lo + 2); p.quadraticCurveTo(0, lo - 5, 23, lo); p.closePath(); });
    if (it.art === 'cap') { cel(c, P(p => { p.moveTo(22, -9); p.bezierCurveTo(22, -35, -24, -35, -24, 0); p.lineTo(-20, 14); p.lineTo(-7, 12); p.lineTo(-7, -7); p.quadraticCurveTo(8, -12, 22, -9); p.closePath(); }), m); line(c, tint(m, -.45), 1.6, -1, -30, -3, -9); line(c, tint(m, -.45), 1.6, -14, -24, -16, -2); cel(c, circ(-1, -31, 3.5), tr, { lw: 1.8 }); }
    if (it.art === 'pot') { cel(c, P(p => p.roundRect(-26, -24, 7, 13, 3)), tint(m, -.3), { lw: 2 }); cel(c, P(p => { p.moveTo(-23, -8); p.lineTo(-20, -36); p.lineTo(18, -37); p.lineTo(23, -9); p.closePath(); }), m, { dx: 7 }); cel(c, P(p => p.roundRect(-26, -12, 52, 6, 3)), tint(m, .15), { lw: 2.2 }); line(c, tint(m, -.4), 2, 4, -32, 8, -26, 3, -22); cel(c, P(p => p.ellipse(30, -22, 8, 5, .2, 0, PI * 2)), '#5d3520', { lw: 2 }); }
    if (it.art === 'legion') {
      cel(c, P(p => { p.moveTo(18, -33); p.quadraticCurveTo(14, -58, -12, -55); p.quadraticCurveTo(-40, -48, -38, -10); p.quadraticCurveTo(-31, -14, -25, -14); p.quadraticCurveTo(-24, -34, 0, -35); p.closePath(); }), col, { in: k => { for (let i = 0; i < 9; i++) { const a = -2.95 + i * .27; line(k, tint(col, -.4), 1.5, Math.cos(a) * 27 - 4, Math.sin(a) * 24 - 10, Math.cos(a) * 46 - 6, Math.sin(a) * 46 - 8); } } });
      cel(c, poly(-23, 0, -35, 14, -18, 12), m); cel(c, dome(), m, { dx: 5 }); cel(c, P(p => { p.moveTo(-10, -8); p.lineTo(2, -8); p.quadraticCurveTo(-1, 4, 7, 13); p.lineTo(5, 24); p.quadraticCurveTo(-11, 14, -10, -8); p.closePath(); }), m, { lw: 2.2 }); cel(c, P(p => p.roundRect(-3, -12, 28, 6, 3)), MET.bronze, { lw: 2 });
    }
    if (it.art === 'laurel') { for (let i = 0; i < 6; i++) { const t = i / 5, x = 19 - t * 40, y = -15 - Math.sin(t * PI) * 8 + t * 9; at(c, x, y, -.6 + t * .4, () => cel(c, P(p => { p.moveTo(-6, 0); p.quadraticCurveTo(0, -9, 9, -3); p.quadraticCurveTo(3, 4, -6, 0); p.closePath(); }), i % 2 ? m : '#b9cf4f', { lw: 1.8, dx: 1, dy: -1 })); } }
    if (it.art === 'thrac') {
      cel(c, P(p => { p.moveTo(-6, -32); p.quadraticCurveTo(-20, -62, -40, -46); p.quadraticCurveTo(-26, -42, -20, -24); p.closePath(); }), tr); cel(c, P(p => { p.moveTo(-24, -6); p.bezierCurveTo(-27, -36, 4, -40, 12, -44); p.quadraticCurveTo(30, -52, 33, -38); p.quadraticCurveTo(22, -40, 23, -8); p.quadraticCurveTo(0, -13, -24, -6); p.closePath(); }), m, { dx: 5 });
      cel(c, P(p => { p.moveTo(-30, 0); p.quadraticCurveTo(0, -18, 31, -7); p.quadraticCurveTo(0, -10, -28, 7); p.closePath(); }), tint(m, .2), { lw: 2.2 }); cel(c, P(p => { p.moveTo(-12, -5); p.lineTo(-1, -7); p.lineTo(6, 20); p.quadraticCurveTo(-10, 16, -12, -5); p.closePath(); }), m, { lw: 2.2 }); c.fillStyle = INK; c.fill(circ(21, -40, 2));
    }
    if (it.art === 'murm') {
      cel(c, P(p => { p.moveTo(17, -30); p.quadraticCurveTo(22, -66, -8, -64); p.quadraticCurveTo(-36, -60, -42, -30); p.quadraticCurveTo(-28, -38, -22, -22); p.closePath(); }), col, { in: k => { for (let i = 0; i < 6; i++) line(k, tr, 2, -18 + i * 6, -28, -34 + i * 10, -62); } });
      cel(c, P(p => { p.moveTo(-23, -6); p.bezierCurveTo(-25, -36, 24, -36, 23, -6); p.lineTo(23, 16); p.quadraticCurveTo(10, 30, -5, 25); p.lineTo(-22, 12); p.closePath(); }), m, { dx: 5 });
      const g = P(p => p.roundRect(0, -6, 21, 24, 4)); c.fillStyle = '#1a1414'; c.fill(g); for (const x of [5, 10.5, 16]) line(c, tint(m, .2), 1.8, x, -5, x, 17); line(c, tint(m, .2), 1.8, 1, 2, 20, 2); line(c, tint(m, .2), 1.8, 1, 10, 20, 10); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(g);
      cel(c, P(p => { p.moveTo(-36, 6); p.quadraticCurveTo(-20, -14, 6, -13); p.quadraticCurveTo(28, -13, 37, -3); p.quadraticCurveTo(10, -9, -8, -5); p.quadraticCurveTo(-24, -1, -36, 6); p.closePath(); }), tint(m, .2), { lw: 2.4 });
    }
    if (it.art === 'mask') {
      cel(c, P(p => { p.moveTo(-2, -32); p.bezierCurveTo(4, -66, -44, -76, -46, -28); p.bezierCurveTo(-46, -8, -40, 12, -46, 26); p.bezierCurveTo(-28, 16, -30, -12, -18, -22); p.closePath(); }), '#a3182a', { in: k => { for (let i = 0; i < 5; i++) line(k, '#6c0e1a', 1.8, -8 - i * 6, -30, -18 - i * 6, -56 + i * 7); } });
      cel(c, P(p => { p.moveTo(-24, 4); p.bezierCurveTo(-27, -38, 25, -38, 24, -6); p.lineTo(23, 14); p.quadraticCurveTo(20, 28, 9, 28); p.quadraticCurveTo(-8, 27, -12, 14); p.closePath(); }), m, { dx: 5 });
      c.fillStyle = '#1a0f0c'; c.fill(P(p => p.ellipse(4, -3, 5, 3.6, .15, 0, PI * 2))); c.fill(P(p => p.ellipse(17, -3, 3.8, 3.4, -.15, 0, PI * 2))); c.fillStyle = '#e2422b'; c.fill(circ(5.5, -3, 1.8)); c.fill(circ(18, -3, 1.6)); line(c, INK, 2.2, 4, 15, 11, 18.5, 19, 14); line(c, tint(m, -.45), 1.8, 11, -4, 14, 7, 9, 8); line(c, tint(m, -.4), 2, -4, -11, 10, -9, 21, -12); cel(c, circ(9, -22, 5), '#c2282d', { lw: 2 });
    }
  }
  /* ---------- Tors z pancerzem ---------- */
  function torso(c, L, gear, sw) {
    const fr = L.frame, W = [1.12, 1, .84][fr], wa = [1.08, .9, .74][fr], sk = LOOK.skin[L.skin], col = LOOK.tunic[L.tunic], tr = LOOK.trim[L.trim], a = ALL[gear.armor], art = a && a.art, m = a ? MET[a.met] : col;
    const body = P(p => { p.moveTo(-20 * W, -58); p.quadraticCurveTo(0, -66, 19 * W, -58); p.quadraticCurveTo(29 * W, -44, 23 * W, -30); p.quadraticCurveTo(18 * wa, -14, 20 * wa, 3); p.lineTo(-19 * wa, 3); p.quadraticCurveTo(-17 * wa, -16, -23 * W, -34); p.quadraticCurveTo(-27 * W, -48, -20 * W, -58); p.closePath(); });
    /* spódniczka / paski skórzane */
    const strips = art && art !== 'quilt', n = 6, len = 30;
    if (strips) for (let i = 0; i < n; i++) { const x = (-19 + i * 38 / (n - 1) * .86) * wa; at(c, x, 0, -sw * (.25 + i * .05), () => { cel(c, P(p => p.roundRect(-1, -2, 8.4 * wa, len, 2)), i % 2 ? '#7c4826' : '#93582f', { lw: 2, dx: 1.5 }); cel(c, circ(3.2 * wa, len - 6, 2.3), a.met === 'gold' ? MET.gold : MET.bronze, { lw: 1.3, dx: .5 }); }); }
    else { const sk2 = P(p => { p.moveTo(-20 * wa, -3); p.lineTo(21 * wa, -3); p.lineTo(25 * wa + sw * 9, 30); p.quadraticCurveTo(0 + sw * 7, 36, -25 * wa + sw * 7, 30); p.closePath(); }); cel(c, sk2, col, { in: k => { line(k, tr, 5, -28 * wa + sw * 7, 29, 0 + sw * 7, 33, 28 * wa + sw * 9, 29); for (const x of [-10, 0, 10]) line(k, tint(col, -.35), 1.8, x * wa, 2, x * 1.2 * wa + sw * 7, 26); } }); }
    cel(c, body, sk);
    if (!a) { /* tunika na jedno ramię */
      const t = fr === 2 ? body : P(p => { p.moveTo(-22 * W, -56); p.lineTo(-8 * W, -63); p.quadraticCurveTo(10 * W, -38, 25 * W, -36); p.quadraticCurveTo(18 * wa, -14, 20 * wa, 3); p.lineTo(-19 * wa, 3); p.quadraticCurveTo(-17 * wa, -16, -23 * W, -34); p.closePath(); });
      cel(c, t, col); if (fr !== 2) { line(c, tr, 3.4, -9 * W, -60, 9 * W, -41, 23 * W, -36); line(c, tint(sk, -.3), 1.8, 7 * W, -50, 15 * W, -46, 23 * W, -49); } else line(c, tr, 3.4, -12 * W, -60, 2, -52, 15 * W, -59);
      for (const x of [-9, 3]) line(c, tint(col, -.35), 1.6, x, -26, x + 2, -8);
    } else {
      const clipIn = f => ({ dx: 5, in: f });
      if (art === 'quilt') cel(c, body, '#c9b98f', clipIn(k => { for (let i = -6; i < 7; i++) { line(k, '#8c7a50', 1.5, i * 10 - 30, -66, i * 10 + 20, 6); line(k, '#8c7a50', 1.5, i * 10 + 30, -66, i * 10 - 20, 6); } }));
      if (art === 'leather') { cel(c, body, m, clipIn(k => { line(k, tint(m, -.4), 2, 2, -60, 3, 4); for (let i = 0; i < 5; i++) line(k, '#e0c38d', 1.8, -1, -48 + i * 11, 6, -44 + i * 11); line(k, tint(m, .25), 2, -16, -40, -4, -36); line(k, tint(m, .25), 2, 9, -37, 20, -41); })); }
      if (art === 'chain') cel(c, body, tint(m, -.15), clipIn(k => { k.strokeStyle = tint(m, -.5); k.lineWidth = 1.2; for (let y = -64; y < 6; y += 5) for (let x = -32 + (y & 1 ? 3 : 0); x < 32; x += 6) { k.beginPath(); k.arc(x, y, 3, 0, PI); k.stroke(); } }));
      if (art === 'plates') { cel(c, body, m, { dx: 5 }); for (let i = 0; i < 5; i++) { const y = -36 + i * 8, w = (22 - i * .6) * (W * .5 + wa * .5) + 2; cel(c, P(p => p.roundRect(-w, y, w * 2, 9, 3)), m, { lw: 2, dx: 6, dy: -3 }); } cel(c, P(p => p.roundRect(-16 * W, -60, 33 * W, 23, 5)), tint(m, .12), { lw: 2.2 }); line(c, INK, 1.8, 2, -59, 2, 2); for (const y of [-50, -31, -23, -15, -7]) cel(c, circ(2, y, 2), MET.bronze, { lw: 1.2, dx: .5 }); }
      if (art === 'muscle' || art === 'lord') {
        cel(c, body, m, { dx: 6, in: k => { const d = tint(m, -.35); k.lineWidth = 2.2; line(k, d, 2.2, -17 * W, -42, -8, -34, 2, -38, 12, -33, 23 * W, -41); line(k, d, 2, 2, -58, 2, -6); line(k, d, 1.8, -8, -25, 12, -25); line(k, d, 1.8, -8, -16, 12, -16); line(k, tint(m, .55), 2, 8, -50, 16 * W, -47); } });
        if (art === 'lord') { at(c, 3, -36, 0, () => { cel(c, circ(0, 0, 11, 10), '#8e1526', { lw: 2.2 }); for (let i = 0; i < 8; i++) at(c, 0, 0, i * PI / 4, () => { c.fillStyle = MET.gold; c.fill(poly(3, -2, 9, 0, 3, 2)); }); cel(c, circ(0, 0, 4), '#fff2c4', { lw: 1.6 }); }); line(c, '#fff2c4', 2.2, -18 * W, -55, 0, -62, 18 * W, -55); }
      }
    }
    cel(c, P(p => p.roundRect(-21 * wa, -4, 42 * wa, 8, 3)), a && a.met === 'gold' ? '#8e1526' : strips ? '#5d3520' : tr, { lw: 2.2 }); cel(c, circ(5, 0, 4.6), a ? MET.gold : MET.bronze, { lw: 1.8, dx: 1 });
  }
  function pauldron(c, gear, L) { const a = ALL[gear.armor]; if (!a || !['plates', 'muscle', 'lord'].includes(a.art)) return; const m = MET[a.met], k = a.art === 'lord' ? 1.25 : 1;
    for (let i = 2; i >= 0; i--) cel(c, P(p => { p.moveTo(-13 * k - i, -4 + i * 6); p.quadraticCurveTo(-10 * k, -15 * k + i * 5, 2, -14 * k + i * 5); p.quadraticCurveTo(13 * k, -12 * k + i * 5, 13 * k + i, -1 + i * 6); p.quadraticCurveTo(0, 5 + i * 6, -13 * k - i, -4 + i * 6); p.closePath(); }), i % 2 ? tint(m, -.12) : m, { lw: 2.2 }); if (a.art === 'lord') cel(c, circ(0, -5, 4.5), '#c2282d', { lw: 1.8 }); }
  function foot(c, x, y, r, L, gear, back) {
    const b = ALL[gear.boots], sk = LOOK.skin[L.skin], s = back ? tint(sk, -.18) : sk;
    at(c, x, y, r, () => { cel(c, P(p => { p.moveTo(-8, -5); p.quadraticCurveTo(0, -9, 7, -5); p.quadraticCurveTo(20, -2, 20, 5); p.lineTo(20, 7); p.lineTo(-9, 7); p.closePath(); }), b && b.armor > 4 ? tint(MET[b.met], back ? -.2 : 0) : s, { lw: 2.3, dx: 2 }); line(c, '#4a2a18', 3.4, -9, 7.5, 20, 7.5); if (!b || b.armor <= 4) { line(c, '#6b3d20', 2.6, 2, -6, 8, 6); line(c, '#6b3d20', 2.6, 9, -3, 13, 6); } });
  }
  function shin(c, kx, ky, fx, fy, L, gear, back) {
    const b = ALL[gear.boots], sk = LOOK.skin[L.skin], s = back ? tint(sk, -.18) : sk, a = Math.atan2(fy - ky, fx - kx); cel(c, capsule(kx, ky, fx, fy, 8.5, 6.2), s);
    if (!b || b.art === 'sandal') { at(c, kx, ky, a, () => { const col = b ? '#8b5630' : '#6b3d20'; for (const x of b ? [13, 20, 27, 34] : [26, 33]) line(c, col, 2.8, x, -7.5, x + 3, 7.5); }); return; }
    const m = tint(MET[b.met], back ? -.2 : 0);
    at(c, kx, ky, a, () => { if (b.art === 'wrap') { cel(c, P(p => p.roundRect(7, -9, 30, 18, 4)), m, { dx: 0, dy: -3 }); for (const x of [13, 20, 27]) line(c, '#e0c38d', 1.8, x, -8, x + 5, 8); } else { cel(c, P(p => { p.moveTo(-5, -12); p.quadraticCurveTo(16, -14, 38, -8); p.lineTo(38, 8); p.quadraticCurveTo(16, 11, 0, 9); p.closePath(); }), m, { dx: 0, dy: -4 }); line(c, tint(m, .5), 1.8, 6, -7, 32, -4); cel(c, circ(0, -2, b.art === 'knee' ? 10 : 7.5), tint(m, .15), { lw: 2.2 }); if (b.art === 'knee') { line(c, INK, 1.8, -3, -5, -3, -3); line(c, INK, 1.8, -3, 2, -3, 0); cel(c, circ(3, -2, 3), '#c2282d', { lw: 1.4 }); } } });
  }
  function cape(c, gear, L, sw) {
    const it = ALL[gear.cape]; if (!it) return; const col = it.col === 'tunic' ? LOOK.tunic[L.tunic] : it.col, tr = LOOK.trim[L.trim], s = sw * 16, len = it.art === 'towel' ? 34 : it.art === 'fur' ? 52 : it.art === 'triumph' ? 74 : 64;
    if (it.art === 'towel') { cel(c, P(p => { p.moveTo(-8, -64); p.quadraticCurveTo(-28, -60, -28 - s * .4, -50 + len); p.lineTo(-13 - s * .4, -46 + len); p.quadraticCurveTo(-8, -40, 8, -62); p.closePath(); }), col, { in: k => { line(k, '#7f9fb0', 3, -32 - s * .4, -59 + len, -8 - s * .4, -55 + len); line(k, '#7f9fb0', 3, -32 - s * .4, -66 + len, -8 - s * .4, -62 + len); } }); return; }
    const e = P(p => { p.moveTo(-6, -63); p.quadraticCurveTo(-32, -62, -33 - s * .5, -20); p.quadraticCurveTo(-36 - s, 6, -44 - s * 1.5, -44 + len + 14); if (it.art === 'fur') for (let i = 0; i < 6; i++) { p.lineTo(-38 + i * 9 - s * 1.3, -44 + len + (i % 2 ? 20 : 8)); } else { p.quadraticCurveTo(-25 - s * 1.2, -44 + len + 26, -4 - s, -44 + len + 14); } p.lineTo(6, -58); p.closePath(); });
    cel(c, e, col, { in: k => { line(k, tint(col, -.4), 2.4, -22, -50, -24 - s * .6, -10, -28 - s * 1.2, -44 + len + 8); line(k, tint(col, -.4), 2.4, -10, -50, -12 - s * .5, -10, -14 - s, -44 + len + 8); if (it.art === 'triumph') line(k, MET.gold, 7, -48 - s * 1.5, -44 + len + 12, -25 - s * 1.2, -44 + len + 22, 0 - s, -44 + len + 11); else if (it.art === 'cape') line(k, tr, 4, -48 - s * 1.5, -44 + len + 13, -25 - s * 1.2, -44 + len + 21, 0 - s, -44 + len + 12); } });
  }
  function capeFront(c, gear, L) { const it = ALL[gear.cape]; if (!it || it.art === 'towel') return; const col = it.col === 'tunic' ? LOOK.tunic[L.tunic] : it.col; if (it.art === 'fur') for (const x of [-18, -9, 0, 9, 17]) cel(c, poly(x - 8, -66, x + 8, -66, x + 2, -48), x % 2 ? col : tint(col, .15), { lw: 2 }); else cel(c, P(p => { p.moveTo(-21, -62); p.quadraticCurveTo(0, -70, 20, -62); p.quadraticCurveTo(8, -50, -2, -51); p.quadraticCurveTo(-16, -52, -21, -62); p.closePath(); }), col, { lw: 2.2 }); cel(c, circ(10, -58, 4.6), MET.gold, { lw: 1.8 }); }

  /* ---------- Pozy ---------- a: bark, e: łokieć, w: nadgarstek, h: biodro, k: kolano, kąty w radianach */
  const POSE = {
    idle:   { lean: .06, head: 0, fa: .1, fe: 1.25, fw: .95, ba: .75, be: .9, fh: -.28, fk: .2, bh: .38, bk: .3, y: 0, rot: 0 },
    stand:  { lean: 0, head: 0, fa: -.12, fe: .75, fw: 1.15, ba: .35, be: .95, fh: -.14, fk: .08, bh: .2, bk: .12, y: 0, rot: 0 },
    wOver:  { lean: -.16, head: .1, fa: 2.5, fe: .9, fw: .8, ba: 1.1, be: .5, fh: -.5, fk: .35, bh: .55, bk: .55, y: 0, rot: 0 },
    sOver:  { lean: .34, head: -.15, fa: 1.15, fe: .15, fw: .1, ba: -.3, be: .9, fh: -.75, fk: .15, bh: .8, bk: .7, y: 0, rot: 0 },
    wThr:   { lean: -.1, head: .05, fa: -.85, fe: 2.05, fw: .4, ba: 1.15, be: .5, fh: -.4, fk: .4, bh: .5, bk: .6, y: 0, rot: 0 },
    sThr:   { lean: .3, head: -.15, fa: 1.25, fe: .15, fw: .15, ba: -.4, be: 1, fh: -.8, fk: .1, bh: .85, bk: .7, y: 0, rot: 0 },
    wSla:   { lean: -.12, head: .08, fa: 1.9, fe: 1.3, fw: 1, ba: .9, be: .8, fh: -.4, fk: .35, bh: .5, bk: .5, y: 0, rot: 0 },
    sSla:   { lean: .24, head: -.1, fa: .85, fe: .2, fw: .25, ba: .1, be: 1, fh: -.6, fk: .15, bh: .65, bk: .55, y: 0, rot: 0 },
    wCle:   { lean: .1, head: 0, fa: -1.35, fe: .35, fw: -.2, ba: .9, be: .7, fh: -.5, fk: .6, bh: .7, bk: .95, y: 0, rot: 0 },
    sCle:   { lean: .3, head: -.1, fa: 1.35, fe: .35, fw: .35, ba: -.5, be: .7, fh: -.8, fk: .25, bh: .8, bk: .8, y: 0, rot: 0 },
    wPun:   { lean: -.08, head: 0, fa: -.7, fe: 2.2, fw: .9, ba: .9, be: 1.3, fh: -.35, fk: .3, bh: .45, bk: .4, y: 0, rot: 0 },
    sPun:   { lean: .26, head: -.1, fa: 1.4, fe: .15, fw: .9, ba: .2, be: 1.8, fh: -.7, fk: .1, bh: .7, bk: .6, y: 0, rot: 0 },
    wBut:   { lean: -.3, head: .3, fa: -.4, fe: .8, fw: 1, ba: -.3, be: .9, fh: -.3, fk: .3, bh: .5, bk: .5, y: 0, rot: 0 },
    sBut:   { lean: .6, head: -.25, fa: -.6, fe: .6, fw: 1, ba: -.5, be: .7, fh: -.7, fk: .1, bh: .7, bk: .6, y: 0, rot: 0 },
    hit:    { lean: -.28, head: .28, fa: -.5, fe: .9, fw: .9, ba: .3, be: .6, fh: -.15, fk: .15, bh: .55, bk: .2, y: 0, rot: 0 },
    dodge:  { lean: -.42, head: .3, fa: .4, fe: 1.3, fw: 1, ba: .9, be: .9, fh: .1, fk: .5, bh: .75, bk: .8, y: 0, rot: 0 },
    guard:  { lean: .14, head: -.05, fa: .55, fe: 1.6, fw: .75, ba: 1.15, be: .75, fh: -.45, fk: .6, bh: .65, bk: .85, y: 0, rot: 0 },
    rest:   { lean: .5, head: -.1, fa: .1, fe: .3, fw: .5, ba: -.3, be: .9, fh: -.3, fk: .2, bh: .45, bk: .5, y: 0, rot: 0 },
    jump:   { lean: .2, head: 0, fa: 1.2, fe: .9, fw: 1, ba: 1.4, be: .4, fh: .2, fk: 1.3, bh: 1.1, bk: 1.3, y: 0, rot: 0 },
    shout:  { lean: -.12, head: .16, fa: 2.3, fe: .4, fw: .55, ba: 1.9, be: .5, fh: -.3, fk: .1, bh: .4, bk: .2, y: 0, rot: 0 },
    cast:   { lean: .1, head: 0, fa: .2, fe: .8, fw: .9, ba: 1.7, be: .1, fh: -.4, fk: .2, bh: .5, bk: .4, y: 0, rot: 0 },
    drink:  { lean: -.18, head: .32, fa: 0, fe: .6, fw: 1, ba: 1.7, be: 1.1, fh: -.2, fk: .1, bh: .3, bk: .15, y: 0, rot: 0 },
    win:    { lean: -.06, head: .1, fa: 2.85, fe: .15, fw: .2, ba: 2.5, be: .5, fh: -.16, fk: .05, bh: .25, bk: .1, y: 0, rot: 0 },
    knee:   { lean: .3, head: -.3, fa: .2, fe: .3, fw: .2, ba: .2, be: .2, fh: .2, fk: 1.75, bh: 1.25, bk: 1.4, y: 0, rot: 0 },
    ko:     { lean: -.05, head: .15, fa: -.7, fe: .35, fw: .3, ba: 1.5, be: .7, fh: .1, fk: .1, bh: .45, bk: .7, y: 0, rot: -1.5 }
  };
  const mix = (a, b, t) => { const r = {}; for (const k in a) r[k] = a[k] + (b[k] - a[k]) * t; return r; };

  /* Całość: stopy w (0,0), patrzy w prawo. Zwraca czubek broni, głowę i środek we współrzędnych płótna. */
  function draw(c, L, gear, pose, o = {}) {
    const out = {}, p = pose, br = Math.sin((o.t || 0) * 2.4) * (o.breath ?? 1), sw = (o.sway || 0) + br * .05, w = ALL[gear.weapon], two = w && w.hands === 2, sh = !two && ALL[gear.shield], limb = [1.1, 1, .86][L.frame], sk = LOOK.skin[L.skin], skB = tint(sk, -.18);
    const pt = (x, y) => { const m = c.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
    const leg = (h, k) => { const [kx, ky] = pol(0, 0, h, 40), [fx, fy] = pol(kx, ky, h - k, 38); return { kx, ky, fx, fy, r: -(h - k) * .35 }; };
    const F = leg(p.fh, p.fk), K = leg(p.bh, p.bk), hip = -Math.max(F.fy, K.fy) - 8;
    c.save(); c.translate(0, p.y); if (p.rot) { c.translate(0, p.rot < 0 ? p.rot * 12 : 0); c.rotate(p.rot); }
    const lean = p.lean + br * .012, inTorso = f => { c.save(); c.translate(0, hip); c.rotate(lean); f(); c.restore(); };
    const arm = (x, y, a, e) => { const [ex, ey] = pol(x, y, a, 27), [hx, hy] = pol(ex, ey, a + e, 26); return { ex, ey, hx, hy, d: a + e }; };
    const FA = arm(-9, -51, p.fa + br * .02, p.fe), wa = FA.d + p.fw; let BA = arm(12, -51, p.ba - br * .02, p.be);
    if (two && p.rot > -.5) { /* druga dłoń chwyta drzewce: odwrotna kinematyka */
      const s = w.cls === 'spear' ? 24 : -15, tx = FA.hx + Math.sin(wa) * s, ty = FA.hy + Math.cos(wa) * s, dx = tx - 12, dy = ty + 51, D = clamp(Math.hypot(dx, dy), 4, 52.5), base = Math.atan2(dx, dy), q = Math.acos(clamp((27 * 27 + D * D - 26 * 26) / (2 * 27 * D), -1, 1)); const [ex, ey] = pol(12, -51, base - q, 27), k = D / Math.max(.01, Math.hypot(dx, dy)); BA = { ex, ey, hx: 12 + dx * k, hy: -51 + dy * k, d: 0 };
    }
    const drawArm = (A, x, back) => { const s = back ? skB : sk; cel(c, capsule(x, -51, A.ex, A.ey, 9.5 * limb, 7.5 * limb), s); cel(c, capsule(A.ex, A.ey, A.hx, A.hy, 7.8 * limb, 5.6 * limb), s); const a = Math.atan2(A.hy - A.ey, A.hx - A.ex); at(c, A.ex, A.ey, a, () => { const g = ALL[gear.armor]; cel(c, P(q => q.roundRect(13, -7.4 * limb, 9, 14.8 * limb, 2)), g && g.armor > 8 ? tint(MET[g.met], back ? -.2 : 0) : LOOK.trim[L.trim], { lw: 2, dx: 1 }); }); };
    const fist = (A, back) => cel(c, circ(A.hx, A.hy, 7 * limb), back ? skB : sk, { lw: 2.3, dx: 1.5 });
    inTorso(() => cape(c, gear, L, sw + (o.wind || 0)));
    inTorso(() => { drawArm(BA, 12, true); if (!two) fist(BA, true); if (sh) at(c, BA.hx + 2, BA.hy, -lean + (p.rot ? .6 : 0) + (BA.d - 1.6) * .25, () => shield(c, sh, L)); if (o.held) { at(c, BA.hx, BA.hy - 8, BA.d > 2.3 ? -2 : 0, () => o.held(c)); } });
    c.save(); c.translate(0, hip);
    cel(c, capsule(4, 0, K.kx, K.ky, 12 * limb, 9 * limb), skB); shin(c, K.kx, K.ky, K.fx, K.fy, L, gear, true); foot(c, K.fx, K.fy, K.r, L, gear, true);
    cel(c, capsule(-4, 0, F.kx - 2, F.ky, 12.5 * limb, 9.5 * limb), sk); shin(c, F.kx - 2, F.ky, F.fx - 2, F.fy, L, gear, false); foot(c, F.fx - 2, F.fy, F.r, L, gear, false);
    c.restore();
    inTorso(() => {
      cel(c, P(q => q.roundRect(-3, -68, 15, 16, 4)), tint(sk, -.12), { lw: 2.2 }); torso(c, L, gear, sw + (p.fh + p.bh) * .4); capeFront(c, gear, L);
      at(c, 5, -84 + br * .7, -p.head * 1 - lean * .5, () => { head(c, L, o.face || 'neutral', gear, o.blink); out.head = pt(0, -30); });
      out.mid = pt(0, -36);
      if (two) fist(BA, true);
      const wep = () => at(c, FA.hx, FA.hy, PI / 2 - wa, () => { if (w) { weapon(c, w); out.tip = pt(w.len, 0); out.base = pt(w.len * .45, 0); } else { out.tip = pt(12, 0); out.base = pt(0, 0); } });
      wep(); drawArm(FA, -9, false); at(c, -9, -51, lean * .2, () => pauldron(c, gear, L)); fist(FA, false);
    });
    c.restore(); return out;
  }
  /* Miniatury przedmiotów do sklepów */
  function icon(c, it, look, S) {
    c.save(); c.translate(S / 2, S / 2); const k = S / 64;
    if (it.slot === 'weapon') { const L = it.len + 30; c.rotate(-PI / 4); const s = Math.min(1, 72 / L) * k; c.scale(s, s); c.translate(-(it.len - (it.hands === 2 ? 30 : 10)) / 2, 0); weapon(c, it); }
    if (it.slot === 'helmet') { c.scale(.72 * k, .72 * k); c.translate(4, 14); helmet(c, it, look); }
    if (it.slot === 'armor') { c.scale(.72 * k, .72 * k); c.translate(0, 17); torso(c, look, { armor: it.id }, 0); at(c, -11, -49, 0, () => pauldron(c, { armor: it.id }, look)); }
    if (it.slot === 'shield') { c.scale(.6 * k, .6 * k); shield(c, it, look); }
    if (it.slot === 'boots') { c.scale(k, k); c.translate(-4, -21); shin(c, 0, 0, 0, 37, look, { boots: it.id }); foot(c, 0, 38, 0, look, { boots: it.id }); }
    if (it.slot === 'cape') { c.scale(.6 * k, .6 * k); c.translate(20, 14); cape(c, { cape: it.id }, look, 0); capeFront(c, { cape: it.id }, look); }
    if (it.slot === 'item') { c.scale(k * 1.15, k * 1.15); item(c, it); }
    c.restore();
  }
  function item(c, it) {
    if (it.kind === 'scroll') { cel(c, P(p => p.rect(-13, -16, 26, 32)), '#ead9ac', { in: k => { for (const y of [-9, 10]) line(k, '#a08858', 1.6, -8, y, 8, y); } }); at(c, 0, 1, 0, () => { if (it.spell === 'fire') cel(c, P(p => { p.moveTo(0, -8); p.quadraticCurveTo(10, 2, 3, 7); p.lineTo(-4, 7); p.quadraticCurveTo(-9, 0, 0, -8); p.closePath(); }), it.col, { lw: 1.8 }); if (it.spell === 'bolt') cel(c, poly(2, -8, -5, 1, 0, 1, -2, 8, 6, -2, 1, -2), it.col, { lw: 1.8 }); if (it.spell === 'stone') cel(c, poly(-8, 7, -4, -4, -1, 2, 3, -8, 8, 7), it.col, { lw: 1.8 }); if (it.spell === 'curse') { cel(c, circ(0, -1, 6), it.col, { lw: 1.8 }); c.fillStyle = INK; c.fill(circ(-2, -1, 1.4)); c.fill(circ(3, -1, 1.4)); line(c, INK, 1.4, -2, 4, 3, 4); } }); for (const y of [-17, 17]) cel(c, P(p => p.roundRect(-17, y - 4, 34, 8, 4)), '#b98b45', { lw: 2.2 }); return; }
    const big = it.big ? 1.2 : 1; c.save(); c.scale(big, big); const b = P(p => { p.moveTo(-4, -13); p.lineTo(-4, -6); p.bezierCurveTo(-17, 0, -15, 17, -6, 17); p.lineTo(6, 17); p.bezierCurveTo(15, 17, 17, 0, 4, -6); p.lineTo(4, -13); p.closePath(); }); cel(c, b, '#d9e6e2', { in: k => { k.fillStyle = it.col; k.fillRect(-20, 0, 40, 30); k.fillStyle = tint(it.col, .45); k.fillRect(-20, 0, 40, 2.5); k.fill(circ(5, 7, 2)); k.fill(circ(-2, 11, 1.5)); } }); cel(c, P(p => p.roundRect(-5, -18, 10, 7, 2)), '#a5713a', { lw: 2 }); line(c, '#ffffffcc', 2, -9, 5, -8, 11); c.restore();
  }
  return { draw, POSE, mix, icon, item, cel, P, poly, circ, line, capsule, at, tint, INK, MET, weapon };
})();
