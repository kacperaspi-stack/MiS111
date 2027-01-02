// node tests/sim.js [liczba spinów]  (domyślnie 1 000 000)
const assert = require('assert');
const E = require('../src/engine.js');

// Taśmy: najwyżej jeden księżyc w oknie bębna (wymaga tego wzór na RTP)
E.REELS.forEach((s, r) => { for (let p = 0; p < s.length; p++)
  assert([0, 1, 2].filter(i => E.symbolAt(r, p + i) === 'K').length <= 1, `bęben ${r + 1}, pozycja ${p}`); });

// Ocena układów
const g = rows => [0, 1, 2, 3, 4].map(r => rows.map(row => row[r]));
const ev = (rows, wild, mult) => E.evaluate(g(rows), 10, wild, mult);
const pay = (k, n) => E.SYMBOLS[k].pay[n - 1] * 10;
assert.equal(ev(['JMBGN', 'WWWWW', 'MJGBN']).total, pay('W', 5));
assert.equal(ev(['JMBGN', 'AAJGN', 'MJGBN']).total, pay('A', 2));
assert.equal(ev(['JMBGN', 'GAAAA', 'MJGBN']).total, 0);                       // tylko od lewej
assert.equal(ev(['KMBGK', 'GAKAA', 'MJGBN']).total, E.SYMBOLS.K.pay[2] * 50); // księżyce x cała stawka
assert.equal(ev(['NMBGN', 'GNANA', 'MJNBJ']).total, pay('N', 5));              // linia 4
assert.equal(ev(['WWWWW', 'WWWWW', 'WWWWW']).wins.length, 5);
// Wilk zastępuje owoce tylko w trybie wild, nigdy księżyca, i liczy się lepsza wygrana
const mid = s => ['JMBGN', s, 'MJGBN'];
assert.equal(ev(mid('GWGJA')).total, 0);
assert.equal(ev(mid('GWGJA'), true).total, pay('G', 3));
assert.equal(ev(mid('WWGJA'), true).total, pay('G', 3));
assert.equal(ev(mid('WWWAJ'), true).total, Math.max(pay('W', 3), pay('A', 4)));
assert.equal(ev(mid('WWWWW'), true).total, pay('W', 5));
assert.equal(ev(mid('KWWWW'), true).total, 0);
assert.equal(ev(mid('GGKGG'), true).total, 0);
assert.equal(ev(mid('GWGJA'), true, 3).total, 3 * pay('G', 3));
// Darmowe spiny: długość zgadza się z tabelą i dokładkami
E.POWERS.forEach((p, i) => { for (let k = 0; k < 2000; k++) {
  const moons = 3 + k % 3, f = E.freeSpins(1, i, moons);
  assert.equal(f.list.length, p.spins[moons - 3] + f.list.reduce((a, x) => a + x.more, 0));
} });
assert.equal(E.chests(2).reduce((a, b) => a + b), 14 * 3);

const pc = x => (100 * x).toFixed(2).replace('.', ',') + '%';
const t = E.theory();
assert(Math.abs(t.rtp - E.TARGET_RTP) < 0.0005, 'RTP z taśm: ' + t.rtp);
t.chapters.forEach((c, i) => assert(Math.abs(c.rtp - E.TARGET_RTP) < 0.012, `rozdział ${i + 1}: ${c.rtp}`));

const n = +process.argv[2] || 1e6, sim = E.simulator();
sim.run(n);
const r = sim.result();
console.log(`Spiny:                 ${n.toLocaleString('pl')}`);
console.log(`RTP zmierzone:         ${pc(r.rtp)} (±${pc(r.margin)} przy 95% pewności)`);
console.log(`RTP z taśm:            ${pc(t.rtp)} = linie ${pc(t.lines)} + księżyce ${pc(t.moons)} + darmowe spiny ${pc(t.free)} + skrzynie ${pc(t.chest)}`);
console.log(`RTP w rozdziałach 1-5: ${t.chapters.map(c => pc(c.rtp)).join(', ')}`);
console.log(`Darmowe spiny:         ${pc(r.freeRtp)}, raz na ${(n / r.free).toFixed(1)} spinu`);
console.log(`Skrzynie:              ${pc(r.chestRtp)}, rozdziałów: ${r.chapters}`);
console.log(`Częstotliwość trafień: ${pc(r.hit)}`);
console.log(`Odchylenie std.:       ${r.sd.toFixed(2)} x stawka, największa wygrana ${r.best} x stawka`);
assert(Math.abs(r.rtp - t.rtp) < 2.5 * r.margin, 'RTP poza zakresem błędu');
assert(Math.abs(r.chestRtp - t.chest) < 0.004, 'skrzynie');

let red = 0; for (let i = 0; i < 1e6; i++) red += E.randomInt(52) < 26;
assert(Math.abs(red / 1e6 - 0.5) < 0.0025);
console.log(`Ryzyko, czerwone:      ${pc(red / 1e6)}\nOK`);
