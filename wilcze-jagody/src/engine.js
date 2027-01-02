// Silnik gry: taśmy bębnów, wypłaty, losowanie, darmowe spiny, rozdziały, symulator.
// Bez DOM, więc ten sam kod działa w grze i w teście w Node.
const Engine = (() => {
  // pay[k] = mnożnik stawki na linię za k+1 symboli od lewej
  const SYMBOLS = {
    W: { name: 'Wilk', pay: [0, 0, 40, 250, 2000] },
    N: { name: 'Granat', pay: [0, 0, 20, 80, 400] },
    G: { name: 'Gruszka', pay: [0, 0, 16, 60, 300] },
    M: { name: 'Morela', pay: [0, 0, 10, 30, 120] },
    J: { name: 'Jabłko', pay: [0, 0, 8, 25, 100] },
    B: { name: 'Wilcze jagody', pay: [0, 0, 8, 20, 80] },
    A: { name: 'Malina', pay: [0, 2, 5, 15, 60] },
    K: { name: 'Księżyc', scatter: true, pay: [0, 0, 2, 10, 50] } // mnożnik całej stawki
  };
  const REELS = [
    'JKAAAWWBBBWNNNBBAWMJKJMMGGGAAJJJMMJJANNG',
    'AAABBWBBWWBMMNJJNNNAMJGGJJWAAAMMMKGGG',
    'JBGJJJKMMMBBBANNNJJWKMMNNBBAGGGAGMMWNWW',
    'WNNKBBBAMMBJAAKJJWWJAAAGBBGGGMMJJNNMM',
    'JGKMAAANBBMMMWMGGGJJMJJJNNBBAAABKWWMMBAG'
  ];
  const LINES = [
    { rows: [1, 1, 1, 1, 1], color: '#ffc22e' },
    { rows: [0, 0, 0, 0, 0], color: '#25e6c8' },
    { rows: [2, 2, 2, 2, 2], color: '#ff4f9a' },
    { rows: [0, 1, 2, 1, 0], color: '#9dff3b' },
    { rows: [2, 1, 0, 1, 2], color: '#ff8a1e' }
  ];
  const TARGET_RTP = 0.9566;
  const HOWL = 73.6;               // średnio co tyle płatnych spinów wilk zamienia cały bęben 2, 3 lub 4
  const MAX_FREE = 40;

  // Moce darmowych spinów. spins: liczba za 3, 4 i 5 księżyców; more: dokładka za 3+ księżyce w trakcie.
  // wild: wilk zastępuje owoce; howl: szansa 1 do N, że cały bęben 2, 3 lub 4 zamieni się w wilki.
  // Wszystkie cztery są warte średnio tyle samo, więc wybór w ostatnim rozdziale nie zmienia RTP.
  const POWERS = [
    { spins: [14, 19, 29], more: 5, mult: () => 2 },
    { spins: [7, 9, 14], more: 2, wild: true, mult: () => 1 },
    { spins: [7, 9, 14], more: 2, howl: 4, mult: () => 1 },
    { spins: [7, 9, 12], more: 2, mult: i => Math.min(10, i + 1) }
  ];
  // Rozdziały: cel w jagodach i moc; w piątym moc wybiera gracz
  const CHAPTERS = [{ goal: 100, power: 0 }, { goal: 200, power: 1 }, { goal: 300, power: 2 }, { goal: 400, power: 3 }, { goal: 500, power: null }];
  // Skrzynie na koniec rozdziału: mnożnik średniej stawki z rozdziału razy jego numer, gracz otwiera trzy
  const CHESTS = [0.5, 0.5, 0.5, 1, 1, 1, 1.5, 2, 6], PICKS = 3;

  // --- Losowanie: crypto.getRandomValues, bez odchylenia modulo ---
  const buf = new Uint32Array(4096);
  let at = buf.length;
  function randomInt(n) {
    const limit = Math.floor(2 ** 32 / n) * n;
    for (;;) {
      if (at === buf.length) { crypto.getRandomValues(buf); at = 0; }
      const v = buf[at++];
      if (v < limit) return v % n;
    }
  }

  const symbolAt = (reel, pos) => {
    const s = REELS[reel], n = s.length;
    return s[((pos % n) + n) % n];
  };
  const stops = () => REELS.map(r => randomInt(r.length));
  const grid = s => s.map((p, r) => [symbolAt(r, p), symbolAt(r, p + 1), symbolAt(r, p + 2)]);
  const withHowl = (g, reel) => g.map((col, r) => r === reel ? ['W', 'W', 'W'] : col);
  const count = (g, sym) => { let n = 0; for (const col of g) for (const s of col) if (s === sym) n++; return n; };

  // Jedna linia: [symbol, ile, mnożnik]. Gdy wild, wilk zastępuje owoce.
  function lineWin(a, wild) {
    let n = 1;
    while (n < 5 && a[n] === a[0]) n++;
    let best = a[0] === 'K' ? 0 : SYMBOLS[a[0]].pay[n - 1], sym = a[0], len = n;
    if (wild) {
      let fruit = null, m = 0;
      while (m < 5 && (a[m] === 'W' || (a[m] !== 'K' && (!fruit || a[m] === fruit)))) { if (a[m] !== 'W') fruit = a[m]; m++; }
      if (fruit && m && SYMBOLS[fruit].pay[m - 1] > best) { best = SYMBOLS[fruit].pay[m - 1]; sym = fruit; len = m; }
    }
    return [sym, len, best];
  }

  // g[bęben][rząd]; wygrana w kredytach i lista trafień
  function evaluate(g, lineBet, wild = false, mult = 1) {
    const wins = [];
    let total = 0;
    LINES.forEach((line, i) => {
      const [sym, n, pay] = lineWin(line.rows.map((row, r) => g[r][row]), wild);
      if (!pay) return;
      const amount = pay * lineBet * mult;
      total += amount;
      wins.push({ line: i, sym, count: n, amount, cells: line.rows.slice(0, n).map((row, reel) => [reel, row]) });
    });
    const moons = count(g, 'K');
    if (moons >= 3) {
      const cells = [];
      g.forEach((col, reel) => col.forEach((s, row) => { if (s === 'K') cells.push([reel, row]); }));
      const amount = SYMBOLS.K.pay[moons - 1] * lineBet * LINES.length * mult;
      total += amount;
      wins.push({ line: -1, sym: 'K', count: moons, amount, cells });
    }
    return { total, wins, moons };
  }

  function play(lineBet) {
    const s = stops(), howl = randomInt(368) < 5 ? 1 + randomInt(3) : -1; // 368 / 5 = HOWL
    const natural = grid(s), g = howl < 0 ? natural : withHowl(natural, howl);
    return { stops: s, howl, mult: 1, ...evaluate(g, lineBet, howl >= 0), berries: count(natural, 'B') };
  }
  // Całe darmowe spiny są losowane od razu, gra tylko je potem pokazuje
  function freeSpins(lineBet, power, moons) {
    const f = POWERS[power], list = [];
    let n = f.spins[Math.min(5, moons) - 3];
    for (let i = 0; i < n; i++) {
      const s = stops(), howl = f.howl && randomInt(f.howl) === 0 ? 1 + randomInt(3) : -1, mult = f.mult(i);
      const e = evaluate(howl < 0 ? grid(s) : withHowl(grid(s), howl), lineBet, !!f.wild || howl >= 0, mult);
      const more = e.moons >= 3 ? Math.min(f.more, MAX_FREE - n) : 0;
      n += more;
      list.push({ stops: s, howl, mult, ...e, more });
    }
    return { list, total: list.reduce((a, x) => a + x.total, 0) };
  }
  function chests(chapter) { // potasowane skrzynie rozdziału
    const a = CHESTS.map(v => v * (chapter + 1));
    for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---------- Dokładne RTP z taśm, bez symulacji ----------
  const share = (sym, r) => [...REELS[r]].filter(c => c === sym).length / REELS[r].length;
  function lineEV(wild, howl) { // suma po wszystkich układach jednej linii; każda linia ma ten sam rozkład
    const keys = Object.keys(SYMBOLS);
    const opts = REELS.map((_, r) => r === howl ? [['W', 1]] : keys.map(k => [k, share(k, r)]));
    let ev = 0;
    const a = Array(5);
    (function go(r, p) {
      if (r === 5) { ev += p * lineWin(a, wild)[2]; return; }
      for (const [k, q] of opts[r]) { a[r] = k; go(r + 1, p * q); }
    })(0, 1);
    return ev;
  }
  function moonDist(howl) { // na taśmie księżyce dzielą co najmniej 3 pola, więc w oknie bębna jest najwyżej jeden
    let d = [1];
    for (let r = 0; r < 5; r++) {
      const q = r === howl ? 0 : 3 * share('K', r), n = Array(d.length + 1).fill(0);
      d.forEach((p, k) => { n[k] += p * (1 - q); n[k + 1] += p * q; });
      d = n;
    }
    return d;
  }
  function spinEV(wild, howl) { // średnia z bębnów 2-4, gdy howl
    const cases = howl ? [1, 2, 3] : [-1], out = { line: 0, moon: 0, p: [0, 0, 0, 0, 0, 0] };
    for (const h of cases) {
      const d = moonDist(h);
      out.line += lineEV(wild, h) / cases.length;
      d.forEach((p, k) => { out.p[k] += p / cases.length; if (k) out.moon += SYMBOLS.K.pay[k - 1] * p / cases.length; });
    }
    return out;
  }
  function theory() {
    const base = spinEV(false, false), howl = spinEV(true, true), h = 1 / HOWL;
    const mix = f => (1 - h) * f(base) + h * f(howl);
    const perSpin = 3 * [0, 1, 2, 3, 4].reduce((a, r) => a + share('B', r), 0); // jagody na spin
    // wartość całych darmowych spinów danej mocy za 3, 4 i 5 księżyców
    const powers = POWERS.map(f => {
      const a = spinEV(!!f.wild, false), b = f.howl ? howl : a, q = f.howl ? 1 / f.howl : 0, p3 = e => e.p[3] + e.p[4] + e.p[5];
      const ev = (1 - q) * (a.line + a.moon) + q * (b.line + b.moon), again = (1 - q) * p3(a) + q * p3(b), memo = {};
      const V = (i, n) => i >= n ? 0 : memo[i + ',' + n] ??= f.mult(i) * ev + again * V(i + 1, Math.min(MAX_FREE, n + f.more)) + (1 - again) * V(i + 1, n);
      const worth = f.spins.map(n => V(0, n));
      return { worth, rtp: mix(x => [3, 4, 5].reduce((s, k) => s + x.p[k] * worth[k - 3], 0)) };
    });
    const chapters = CHAPTERS.map(({ goal, power }, c) => {
      const free = power === null ? powers.reduce((a, p) => a + p.rtp, 0) / powers.length : powers[power].rtp;
      const chest = CHESTS.reduce((a, b) => a + b) / CHESTS.length * PICKS * (c + 1) * perSpin / goal;
      const lines = mix(x => x.line), moons = mix(x => x.moon);
      return { lines, moons, free, chest, rtp: lines + moons + free + chest, spins: goal / perSpin };
    });
    const all = chapters.reduce((a, c) => a + c.spins, 0), avg = k => chapters.reduce((a, c) => a + c[k] * c.spins, 0) / all;
    return { rtp: avg('rtp'), lines: avg('lines'), moons: avg('moons'), free: avg('free'), chest: avg('chest'), chapters, powers, trigger: mix(x => x.p[3] + x.p[4] + x.p[5]) };
  }

  // Symulator porcjami, żeby przeglądarka nie zamarła. Przechodzi rozdziały po kolei, w kółko.
  function simulator() {
    const s = { spins: 0, won: 0, hits: 0, sq: 0, best: 0, free: 0, freeWon: 0, chapters: 0, chestWon: 0, howls: 0 }, n = LINES.length;
    let ch = 0, berries = 0;
    return {
      run(times) {
        for (let i = 0; i < times; i++) {
          const r = play(1);
          let x = r.total / n;
          if (x) s.hits++;
          if (r.howl >= 0) s.howls++;
          if (r.moons >= 3) {
            const power = CHAPTERS[ch].power ?? randomInt(POWERS.length), won = freeSpins(1, power, r.moons).total / n;
            s.free++; s.freeWon += won; x += won;
          }
          berries += r.berries;
          if (berries >= CHAPTERS[ch].goal) {
            berries -= CHAPTERS[ch].goal;
            const prize = chests(ch).slice(0, PICKS).reduce((a, b) => a + b);
            x += prize; s.chestWon += prize; s.chapters++;
            ch = (ch + 1) % CHAPTERS.length;
          }
          s.spins++; s.won += x; s.sq += x * x;
          if (x > s.best) s.best = x;
        }
      },
      result() {
        const rtp = s.won / s.spins, sd = Math.sqrt(s.sq / s.spins - rtp * rtp);
        return { ...s, rtp, hit: s.hits / s.spins, sd, margin: 1.96 * sd / Math.sqrt(s.spins), freeRtp: s.freeWon / s.spins, chestRtp: s.chestWon / s.spins };
      }
    };
  }

  return { SYMBOLS, REELS, LINES, TARGET_RTP, CHAPTERS, POWERS, PICKS, HOWL, randomInt, symbolAt, grid, withHowl, count, evaluate, play, freeSpins, chests, theory, simulator };
})();
if (typeof module !== 'undefined') module.exports = Engine;
