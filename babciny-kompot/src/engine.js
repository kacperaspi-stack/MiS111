// Silnik gry: taśmy bębnów, tabela wypłat, losowanie i ocena układu.
// Bez DOM, więc ten sam kod działa w grze i w teście w Node.
const Engine = (() => {
  // Litera na taśmie -> symbol. pay[k] = mnożnik stawki na linię za k+1 symboli od lewej.
  const SYMBOLS = {
    S: { name: 'Słoik kompotu', pay: [0, 0, 90, 900, 6000] },
    T: { name: 'Truskawka', pay: [0, 0, 45, 240, 900] },
    G: { name: 'Gruszka', pay: [0, 0, 35, 160, 600] },
    M: { name: 'Morela', pay: [0, 0, 20, 60, 240] },
    J: { name: 'Jabłko', pay: [0, 0, 18, 50, 180] },
    B: { name: 'Borówki', pay: [0, 0, 15, 40, 150] },
    R: { name: 'Rabarbar', pay: [0, 3, 12, 35, 120] },
    P: { name: 'Pszczoła', scatter: true, pay: [0, 0, 3, 15, 80] } // mnożnik całej stawki
  };
  const REELS = [
    'JPRRRSSBBBSTTTBBRSMJPJMMGGGRRJJJMMJJRTTG',
    'RRRBBSBBSSBMMTJJTTTRMJGGJJSRRRMMMPGGG',
    'JBGJJJPMMMBBBRTTTJJSPMMTTBBRGGGRGMMSTSS',
    'STTPBBBRMMBJRRPJJSSJRRRGBBGGGMMJJTTMM',
    'JGPMRRRTBBMMMSMGGGJJMJJJTTBBRRRBPSSMMBRG'
  ];
  const LINES = [
    { rows: [1, 1, 1, 1, 1], color: '#1f4fb5' },
    { rows: [0, 0, 0, 0, 0], color: '#d81e5b' },
    { rows: [2, 2, 2, 2, 2], color: '#0c8f7a' },
    { rows: [0, 1, 2, 1, 0], color: '#e8730c' },
    { rows: [2, 1, 0, 1, 2], color: '#7b3fb0' }
  ];
  const TARGET_RTP = 0.9566;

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
  const spin = () => REELS.map(r => randomInt(r.length));
  const grid = stops => stops.map((p, r) => [symbolAt(r, p), symbolAt(r, p + 1), symbolAt(r, p + 2)]);

  // g[bęben][rząd]; zwraca wygraną w kredytach i listę trafień
  function evaluate(g, lineBet) {
    const wins = [];
    let total = 0;
    LINES.forEach((line, i) => {
      const sym = g[0][line.rows[0]];
      if (SYMBOLS[sym].scatter) return;
      let count = 1;
      while (count < 5 && g[count][line.rows[count]] === sym) count++;
      const amount = SYMBOLS[sym].pay[count - 1] * lineBet;
      if (!amount) return;
      total += amount;
      wins.push({ line: i, sym, count, amount, cells: line.rows.slice(0, count).map((row, reel) => [reel, row]) });
    });
    const cells = [];
    g.forEach((col, reel) => col.forEach((s, row) => { if (s === 'P') cells.push([reel, row]); }));
    const amount = cells.length ? SYMBOLS.P.pay[Math.min(5, cells.length) - 1] * lineBet * LINES.length : 0;
    if (amount) {
      total += amount;
      wins.push({ line: -1, sym: 'P', count: cells.length, amount, cells });
    }
    return { total, wins };
  }

  // Dokładne RTP policzone z taśm, bez symulacji
  function theoreticalRtp() {
    const share = (sym, r) => [...REELS[r]].filter(c => c === sym).length / REELS[r].length;
    let rtp = 0;
    for (const [sym, { pay, scatter }] of Object.entries(SYMBOLS)) {
      if (scatter) {
        // Pszczoły dzielą na taśmie co najmniej 3 pola, więc w oknie bębna jest najwyżej jedna
        let dist = [1];
        for (let r = 0; r < 5; r++) {
          const q = 3 * share(sym, r), next = Array(dist.length + 1).fill(0);
          dist.forEach((p, k) => { next[k] += p * (1 - q); next[k + 1] += p * q; });
          dist = next;
        }
        for (let k = 1; k <= 5; k++) rtp += pay[k - 1] * dist[k];
      } else {
        let p = 1;
        for (let k = 1; k <= 5; k++) {
          p *= share(sym, k - 1);
          rtp += pay[k - 1] * p * (k < 5 ? 1 - share(sym, k) : 1);
        }
      }
    }
    return rtp;
  }

  // Symulator porcjami, żeby przeglądarka nie zamarła
  function simulator() {
    const s = { spins: 0, bet: 0, won: 0, hits: 0, sq: 0, best: 0, bySymbol: {} };
    return {
      run(n) {
        for (let i = 0; i < n; i++) {
          const { total, wins } = evaluate(grid(spin()), 1);
          const x = total / LINES.length;
          s.spins++; s.bet += LINES.length; s.won += total; s.sq += x * x;
          if (total) s.hits++;
          if (x > s.best) s.best = x;
          for (const w of wins) s.bySymbol[w.sym] = (s.bySymbol[w.sym] || 0) + w.amount;
        }
      },
      result() {
        const rtp = s.won / s.bet, sd = Math.sqrt(s.sq / s.spins - rtp * rtp);
        return { spins: s.spins, bet: s.bet, won: s.won, rtp, hit: s.hits / s.spins, sd, best: s.best,
          margin: 1.96 * sd / Math.sqrt(s.spins), bySymbol: s.bySymbol };
      }
    };
  }

  return { SYMBOLS, REELS, LINES, TARGET_RTP, randomInt, symbolAt, spin, grid, evaluate, theoreticalRtp, simulator };
})();
if (typeof module !== 'undefined') module.exports = Engine;
