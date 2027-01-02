// node tests/sim.js [liczba spinów]  (domyślnie 1 000 000)
const assert = require('assert');
const E = require('../src/engine.js');

// Taśmy: najwyżej jedna pszczoła w oknie bębna (wymaga tego wzór na RTP)
E.REELS.forEach((s, r) => { for (let p = 0; p < s.length; p++)
  assert([0, 1, 2].filter(i => E.symbolAt(r, p + i) === 'P').length <= 1, `bęben ${r + 1}, pozycja ${p}`); });

// Ocena układów
const g = rows => [0, 1, 2, 3, 4].map(r => rows.map(row => row[r]));
const ev = (...rows) => E.evaluate(g(rows), 10);
assert.equal(ev('JMBGT', 'SSSSS', 'MJGBT').total, 60000);
assert.equal(ev('JMBGT', 'RRJGT', 'MJGBT').total, 30);
assert.equal(ev('JMBGT', 'GRRRR', 'MJGBT').total, 0);           // tylko od lewej
assert.equal(ev('PMBGP', 'GRPRR', 'MJGBT').total, 3 * 50);       // pszczoły x cała stawka
assert.equal(ev('SSSSS', 'SSSSS', 'SSSSS').wins.length, 5);
assert.equal(ev('TMBGT', 'GTRTR', 'MJTBJ').total, 9000);          // linia 4
assert.equal(ev('MJGBJ', 'GTBTR', 'TMBGT').total, 0);

const theory = E.theoreticalRtp();
assert(Math.abs(theory - E.TARGET_RTP) < 0.0005);

const n = +process.argv[2] || 1e6, sim = E.simulator();
sim.run(n);
const r = sim.result(), pc = x => (100 * x).toFixed(2) + '%';
console.log(`Spiny:                ${n.toLocaleString('pl')}`);
console.log(`RTP zmierzone:        ${pc(r.rtp)} (±${pc(r.margin)} przy 95% pewności)`);
console.log(`RTP z taśm:           ${pc(theory)}`);
console.log(`Częstotliwość trafień: ${pc(r.hit)}`);
console.log(`Odchylenie std.:      ${r.sd.toFixed(2)} x stawka`);
console.log(`Największa wygrana:   ${r.best} x stawka`);
assert(Math.abs(r.rtp - theory) < 2.5 * r.margin, 'RTP poza zakresem błędu');

let red = 0; for (let i = 0; i < 1e6; i++) red += E.randomInt(52) < 26;
console.log(`Ryzyko, czerwone:     ${pc(red / 1e6)}`);
assert(Math.abs(red / 1e6 - 0.5) < 0.0025);
console.log('OK');
