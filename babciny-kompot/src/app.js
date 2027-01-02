{
  const $ = id => document.getElementById(id);
  const { SYMBOLS, LINES } = Engine;
  const START_CREDIT = 100000, KEY = 'babciny-kompot-v1', MAX_GAMBLE = 5, MAX_HISTORY = 10;
  const BETS = [1, 2, 5, 10, 20, 40, 80, 100, 200, 500];
  const DENOMS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => n.toLocaleString('pl-PL', { useGrouping: 'always' });
  const money = n => (n * DENOMS[S.denom]).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' DEMO';
  const plural = (n, one, few, many) => n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  const credits = n => `${fmt(n)} ${plural(n, 'kredyt', 'kredyty', 'kredytów')}`;

  // ---------- Stan i zapis ----------
  const S = { credit: START_CREDIT, pending: 0, bet: 3, denom: 2, muted: false, cards: [], stops: [3, 8, 15, 20, 30] };
  const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY)) || {};
      if (int(d.credit, 0, Number.MAX_SAFE_INTEGER)) S.credit = d.credit;
      // Wygrana czekająca na odbiór w chwili zamknięcia strony nie przepada
      if (int(d.pending, 0, Number.MAX_SAFE_INTEGER)) S.credit += d.pending;
      if (int(d.bet, 0, BETS.length - 1)) S.bet = d.bet;
      if (int(d.denom, 0, DENOMS.length - 1)) S.denom = d.denom;
      S.muted = d.muted === true;
      if (Array.isArray(d.cards)) S.cards = d.cards.filter(c => int(c, 0, 51)).slice(0, MAX_HISTORY);
      if (Array.isArray(d.stops) && d.stops.length === 5 && d.stops.every((p, r) => int(p, 0, Engine.REELS[r].length - 1))) S.stops = d.stops;
    } catch { /* brak dostępu do localStorage: gra działa bez zapisu */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* jw. */ } }

  let mode = 'idle';            // idle | spin | win | gamble
  let result = { total: 0, wins: [] };
  let lastWin = 0, step = 0, revealing = false;
  let auto = 0;                 // pozostałe spiny, Infinity = bez limitu
  let autoOn = false;
  let timer = 0;
  const lineBet = () => BETS[S.bet];
  const totalBet = () => lineBet() * LINES.length;

  // ---------- Obrazki ----------
  const art = {};
  const uri = k => 'data:image/svg+xml,' + encodeURIComponent(ART[k]);
  const ready = Promise.all(Object.keys(ART).map(k => new Promise(res => {
    const i = new Image(); i.onload = i.onerror = res; i.src = uri(k); art[k] = i;
  })));

  // ---------- Bębny na canvasie ----------
  const cv = $('reels'), cx = cv.getContext('2d');
  let W = 0, H = 0, cw = 0, ch = 0;
  const sprites = {};
  let reels = S.stops.map(() => null);
  let drops = [], winAt = 0, last = 0, running = false;

  function resize() {
    const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    W = r.width; H = r.height; cw = W / 5; ch = H / 3;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
    const size = Math.min(cw, ch) * 0.92;
    for (const k in art) {
      const c = sprites[k] = document.createElement('canvas');
      c.width = c.height = Math.round(size * d); c.size = size;
      c.getContext('2d').drawImage(art[k], 0, 0, c.width, c.height);
    }
    kick();
  }
  const settled = r => { const p = S.stops[r]; return { list: [-1, 0, 1, 2, 3].map(i => Engine.symbolAt(r, p + i)), off: 0, done: true }; };

  function startReels(from) {
    const now = performance.now();
    reels = S.stops.map((p, r) => {
      const n = 14 + r * 6, list = [];
      for (let i = -1; i < n; i++) list.push(Engine.symbolAt(r, p + i));
      for (let i = 0; i < 4; i++) list.push(Engine.symbolAt(r, from[r] + i));
      // list[1..3] to wynik, list[n+1..n+3] to obecny widok; przesuwamy się od n do 0
      return { list, off: n, n, t0: now, dur: calm ? 120 + r * 60 : 650 + r * 260, done: false, fast: false };
    });
    kick();
  }
  function hurry() { // drugi Start podczas kręcenia: zatrzymaj szybciej
    const now = performance.now();
    reels.forEach((q, r) => { if (!q.done && !q.fast) { q.fast = true; q.n = Math.min(q.off, 5); q.t0 = now; q.dur = 110 + r * 45; } });
  }
  function ease(t) { // stała prędkość, hamowanie i małe odbicie na końcu
    if (t >= 1) return 1;
    const k = 0.72, v = 1.17;
    if (t < k) return v * t;
    const u = (t - k) / (1 - k), a = v * k, m = v * (1 - k); // krzywa Hermite'a: od prędkości v do zera
    return (2 * u ** 3 - 3 * u ** 2 + 1) * a + (u ** 3 - 2 * u ** 2 + u) * m + (-2 * u ** 3 + 3 * u ** 2);
  }

  function shownWins(now) { // najpierw wszystkie razem, potem po kolei
    if (!result.wins.length || mode === 'spin') return [];
    const n = Math.floor((now - winAt) / 1200);
    return n < 1 || result.wins.length === 1 ? result.wins : [result.wins[(n - 1) % result.wins.length]];
  }
  const centre = (reel, row) => [(reel + 0.5) * cw, (row + 0.5) * ch];

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    let busy = false;
    const shown = shownWins(now), lit = new Set(shown.flatMap(w => w.cells.map(c => c.join())));
    cx.fillStyle = '#fff1cf'; cx.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) {
      const q = reels[r] || (reels[r] = settled(r));
      if (!q.done) {
        const t = (now - q.t0) / q.dur;
        q.off = q.n * (1 - ease(t));
        if (t >= 1) { reels[r] = settled(r); stopped(r); } else busy = true;
      }
      const { list, off } = reels[r], top = Math.floor(off), x = r * cw;
      if (r % 2) { cx.fillStyle = '#ffe7b3'; cx.fillRect(x, 0, cw, H); }
      for (let i = -1; i <= 3; i++) {
        const s = list[top + i + 1], sp = sprites[s];
        if (!sp) continue;
        const on = lit.has(`${r},${i}`), dim = lit.size && !on;
        const [mx, y0] = centre(r, i), my = y0 + (top - off) * ch;
        if (on) { cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x + 4, i * ch + 4, cw - 8, ch - 8, 12); cx.fill(); }
        cx.save(); cx.translate(mx, my);
        if (on && !calm) { const a = (now - winAt) / 1000; cx.rotate(Math.sin(a * 9 + r) * 0.07); const k = 1 + 0.06 * Math.sin(a * 6); cx.scale(k, k); }
        cx.globalAlpha = dim ? 0.38 : 1;
        cx.drawImage(sp, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
        cx.restore();
      }
    }
    // półki kredensu i słupki między bębnami
    cx.fillStyle = '#8d4a18';
    for (let r = 1; r < 5; r++) cx.fillRect(r * cw - 3, 0, 6, H);
    if (!reels.some(q => !q.done)) { cx.fillStyle = 'rgba(141,74,24,.22)'; for (let i = 1; i < 3; i++) cx.fillRect(0, i * ch - 1.5, W, 3); }
    for (const w of shown) drawLine(w);
    drops = drops.filter(d => (d.life -= dt) > 0);
    for (const d of drops) {
      d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      cx.globalAlpha = Math.min(1, d.life * 2); cx.fillStyle = d.c; cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, 7); cx.fill();
    }
    cx.globalAlpha = 1;
    tags(shown);
    return busy || drops.length || (result.wins.length && mode !== 'spin' && mode !== 'gamble');
  }
  function drawLine(w) {
    if (w.line < 0) return;
    const { rows, color } = LINES[w.line], pts = rows.map((row, r) => centre(r, row));
    pts.unshift([0, pts[0][1]]); pts.push([W, pts[4 + 1][1]]);
    for (const [c, width] of [['#fff', 9], [color, 5]]) {
      cx.strokeStyle = c; cx.lineWidth = width; cx.lineJoin = 'round';
      cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    }
    cx.strokeStyle = color; cx.lineWidth = 4;
    for (const [r, row] of w.cells) { cx.beginPath(); cx.roundRect(r * cw + 6, row * ch + 5, cw - 12, ch - 10, 12); cx.stroke(); }
  }
  let tagKey = '';
  function tags(shown) {
    const on = shown.filter(w => w.line >= 0).map(w => w.line), key = on.join();
    if (key === tagKey) return;
    tagKey = key;
    document.querySelectorAll('.tags b').forEach(b => {
      const hit = on.includes(+b.dataset.l);
      b.classList.toggle('on', hit); b.classList.toggle('dim', on.length > 0 && !hit);
    });
  }
  function splash(cells, n) {
    if (calm) return;
    const cols = ['#d81e5b', '#f6b93b', '#1f4fb5', '#8cc63f', '#fff'];
    for (const [r, row] of cells) for (let i = 0; i < n; i++) {
      const [x, y] = centre(r, row);
      drops.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 260, r: 2 + Math.random() * 5, life: 0.6 + Math.random() * 0.6, c: cols[i % 5] });
    }
  }
  function frame(now) { if (draw(now)) requestAnimationFrame(frame); else running = false; }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  // ---------- Przebieg gry ----------
  function say(text, good) { $('msg').textContent = text; $('msg').classList.toggle('good', !!good); }

  function press() { // Start i spacja
    if (revealing) return;
    if (mode === 'spin') return hurry();
    if (mode === 'win' || mode === 'gamble') return collect();
    spin();
  }
  function spin() {
    clearTimeout(timer);
    if (S.credit < totalBet()) {
      auto = 0;
      say(S.credit >= LINES.length ? 'Za mało kredytów na tę stawkę. Zmniejsz ją przyciskiem −.' : 'Spiżarnia pusta. Zresetuj saldo, żeby grać dalej.');
      return render();
    }
    const from = S.stops;
    S.credit -= totalBet();
    S.stops = Engine.spin();
    result = Engine.evaluate(Engine.grid(S.stops), lineBet());
    S.pending = result.total;
    save(); // wynik jest zapisany, zanim bębny staną
    if (auto) auto--;
    mode = 'spin'; lastWin = 0; step = 0; drops = [];
    say(autoOn ? `Autoplay: ${auto === Infinity ? 'bez limitu' : 'zostało ' + auto}` : 'Mieszamy w garnku…');
    Sound.spin();
    startReels(from);
    render();
  }
  function stopped(r) {
    const bees = Engine.grid(S.stops).slice(0, r + 1).flat().filter(s => s === 'P').length;
    Sound.reelStop(r);
    if (Engine.grid(S.stops)[r].includes('P') && bees + (4 - r) >= 3) Sound.bee(bees);
    if (r === 4) { Sound.stopRattle(); timer = setTimeout(finish, 120); }
  }
  function finish() {
    winAt = performance.now();
    if (!result.total) {
      mode = 'idle';
      say('Tym razem nic. Nastaw następny garnek.');
      if (autoOn) next(350);
      return render();
    }
    mode = 'win'; lastWin = result.total;
    const ratio = result.total / totalBet();
    Sound.win(ratio);
    const seen = new Map(result.wins.flatMap(w => w.cells).map(c => [c.join(), c]));
    splash([...seen.values()], ratio >= 10 ? 22 : 9);
    say(describe(), true);
    countUp(result.total, Math.min(1400, 350 + ratio * 30));
    if (autoOn) next(ratio >= 10 ? 3200 : 1700);
    render(); kick();
  }
  function describe() {
    const head = result.total >= totalBet() * 50 ? 'Pełna spiżarnia!' : result.total >= totalBet() * 10 ? 'Kompot się udał!' : 'Wygrana!';
    if (result.wins.length > 1) return `${head} ${credits(result.total)} za ${result.wins.length} ${plural(result.wins.length, 'układ', 'układy', 'układów')}`;
    const w = result.wins[0];
    return `${head} ${SYMBOLS[w.sym].name} × ${w.count}${w.line < 0 ? '' : `, linia ${w.line + 1}`}: ${credits(w.amount)}`;
  }
  let counter = 0;
  function countUp(to, ms) {
    cancelAnimationFrame(counter);
    if (calm) return;
    const t0 = performance.now(), tick = now => {
      if (mode !== 'win') return;
      const k = Math.min(1, (now - t0) / ms);
      $('won').textContent = fmt(Math.round(to * k));
      if (k < 1) counter = requestAnimationFrame(tick);
    };
    counter = requestAnimationFrame(tick);
  }
  function collect() {
    clearTimeout(timer);
    const n = S.pending;
    S.credit += n; S.pending = 0; lastWin = n; mode = 'idle'; step = 0;
    save();
    Sound.collect();
    say(`Odebrano ${credits(n)}. Można grać dalej.`);
    if (autoOn) next(250);
    render(); kick();
  }

  // ---------- Autoplay ----------
  function next(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!autoOn) return;
      if (mode === 'win') return collect();
      if (mode !== 'idle') return;
      if (!auto) { stopAuto('Autoplay zakończony.'); return; }
      spin();
      if (mode !== 'spin') { autoOn = false; render(); }
    }, ms);
  }
  function stopAuto(text) {
    autoOn = false; auto = 0;
    if (mode !== 'spin') clearTimeout(timer); // w trakcie spinu timer dokańcza wynik
    if (text && mode !== 'win') say(text);
    render();
  }

  // ---------- Ryzyko ----------
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['♥', '♦', '♠', '♣'];
  const isRed = c => c < 26, face = c => RANKS[c % 13] + SUITS[Math.floor(c / 13)];
  function backCard() { $('card').className = 'card back'; $('card').textContent = ''; }
  function openGamble() {
    if (mode !== 'win' || autoOn) return;
    clearTimeout(timer);
    mode = 'gamble'; step = 0; backCard(); tags([]);
    Sound.click();
    say('Zgadnij kolor karty albo odbierz wygraną.');
    render();
    $('red').focus({ preventScroll: true });
  }
  function guess(red) {
    if (mode !== 'gamble' || revealing) return;
    const card = Engine.randomInt(52), hit = isRed(card) === red;
    S.pending = hit ? S.pending * 2 : 0;
    S.cards = [card, ...S.cards].slice(0, MAX_HISTORY);
    save(); // rozstrzygnięte przed animacją, odświeżenie strony nic nie zmieni
    revealing = true;
    $('card').className = `card flip ${isRed(card) ? 'red' : ''}`;
    $('card').textContent = face(card);
    Sound.card();
    if (hit) {
      step++; lastWin = S.pending;
      Sound.gambleWin(step);
      say(`${isRed(card) ? 'Czerwona' : 'Czarna'}! Masz już ${credits(S.pending)}.`, true);
    } else {
      lastWin = 0;
      Sound.gambleLose();
      say(`${isRed(card) ? 'Czerwona' : 'Czarna'}. Wygrana przepadła.`);
    }
    render();
    setTimeout(() => {
      revealing = false;
      if (!hit) { mode = 'idle'; step = 0; result = { total: 0, wins: [] }; } else if (step >= MAX_GAMBLE) return collect(); else backCard();
      render(); kick();
    }, hit ? 1100 : 1500);
  }

  // ---------- Interfejs ----------
  const paysHtml = (k, hit = 0) => SYMBOLS[k].pay.map((m, i) => m ? `<i class="${hit === i + 1 ? 'on' : ''}">${i + 1}×</i><b class="${hit === i + 1 ? 'on' : ''}">${fmt(m * (SYMBOLS[k].scatter ? totalBet() : lineBet()))}</b>` : '').reverse().join('');
  let sideKey = '';
  function render() {
    const busy = mode !== 'idle' || autoOn;
    $('credit').textContent = fmt(S.credit); $('creditDemo').textContent = money(S.credit);
    const won = mode === 'spin' ? 0 : lastWin;
    $('won').textContent = fmt(won); $('wonDemo').textContent = money(won);
    $('lineBet').textContent = fmt(lineBet()); $('bet').textContent = fmt(totalBet()); $('betDemo').textContent = money(totalBet());
    $('denom').textContent = DENOMS[S.denom].toLocaleString('pl-PL', { minimumFractionDigits: 2 });
    $('betDown').disabled = busy || S.bet === 0; $('betUp').disabled = busy || S.bet === BETS.length - 1;
    $('denDown').disabled = busy || S.denom === 0; $('denUp').disabled = busy || S.denom === DENOMS.length - 1;
    const canRisk = mode === 'win' && !autoOn;
    $('risk').disabled = !canRisk; $('risk').classList.toggle('ready', canRisk);
    $('auto').textContent = autoOn ? 'Zatrzymaj' : 'Autoplay'; $('auto').classList.toggle('on', autoOn);
    $('auto').disabled = !autoOn && mode !== 'idle';
    $('start').textContent = mode === 'spin' ? 'Stop' : mode === 'idle' ? 'Start' : 'Odbierz';
    $('start').disabled = revealing;
    $('reset').disabled = busy; $('test').disabled = busy;
    $('gamble').hidden = mode !== 'gamble';
    if (mode === 'gamble') {
      $('gStake').textContent = fmt(S.pending); $('gPrize').textContent = fmt(S.pending * 2);
      $('red').disabled = $('black').disabled = revealing;
      $('cards').innerHTML = S.cards.map(c => `<li class="${isRed(c) ? 'red' : ''}">${face(c)}</li>`).join('') || 'jeszcze żadnej';
    }
    const hits = {};
    if (mode === 'win') for (const w of result.wins) hits[w.sym] = Math.max(hits[w.sym] || 0, w.count);
    const key = S.bet + JSON.stringify(hits);
    if (key !== sideKey) {
      sideKey = key;
      $('side').innerHTML = Object.keys(SYMBOLS).map(k => `<li class="${hits[k] ? 'hit' : ''}"><img src="${uri(k)}" alt="${SYMBOLS[k].name}"><div class="pays">${paysHtml(k, hits[k])}</div></li>`).join('');
    }
    $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${S.muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 010 7M19.5 6a9 9 0 010 12"/>'}</svg>`;
    $('mute').setAttribute('aria-pressed', S.muted);
  }

  const tagTop = [[50, 0], [11, 1], [89, 2], [25, 3], [75, 4]];
  for (const id of ['tagsL', 'tagsR']) $(id).innerHTML = tagTop.map(([y, l]) => `<b data-l="${l}" style="top:${y}%;--c:${LINES[l].color}">${l + 1}</b>`).join('');

  function change(key, by, list) {
    if (mode !== 'idle' || autoOn) return;
    S[key] = Math.max(0, Math.min(list.length - 1, S[key] + by));
    lastWin = 0; result = { total: 0, wins: [] };
    Sound.click(); save();
    say(key === 'bet' ? `Stawka: ${credits(totalBet())} na spin.` : `1 kredyt = ${$('denom').textContent = DENOMS[S.denom].toLocaleString('pl-PL', { minimumFractionDigits: 2 })} DEMO.`);
    render(); kick();
  }
  const open = id => { Sound.click(); $(id).showModal(); $(id).scrollTop = 0; };
  const on = (id, fn) => $(id).addEventListener('click', fn);
  on('start', press);
  on('betDown', () => change('bet', -1, BETS)); on('betUp', () => change('bet', 1, BETS));
  on('denDown', () => change('denom', -1, DENOMS)); on('denUp', () => change('denom', 1, DENOMS));
  on('risk', openGamble); on('red', () => guess(true)); on('black', () => guess(false));
  function toggleMute() { S.muted = !S.muted; Sound.setMuted(S.muted); if (!S.muted) Sound.click(); save(); render(); }
  on('mute', toggleMute);
  on('paytable', () => {
    $('payInfo').textContent = `Kwoty w kredytach przy stawce ${fmt(lineBet())} na linię (${fmt(totalBet())} za spin). Zmieniają się razem ze stawką.`;
    $('payGrid').innerHTML = Object.keys(SYMBOLS).map(k => `<div><img src="${uri(k)}" alt=""><div><strong>${SYMBOLS[k].name}</strong><div class="pays">${paysHtml(k)}</div></div></div>`).join('');
    $('lineGrid').innerHTML = LINES.map((l, i) => `<div><svg viewBox="0 0 100 60" role="img" aria-label="Przebieg linii ${i + 1}">${[0, 1, 2, 3, 4].map(r => [0, 1, 2].map(y => `<rect x="${r * 20 + 1}" y="${y * 20 + 1}" width="18" height="18" rx="4" fill="${l.rows[r] === y ? l.color : '#e6dcbb'}"/>`).join('')).join('')}</svg><span>${i + 1}</span></div>`).join('');
    open('payDlg');
  });
  on('auto', () => autoOn ? (Sound.click(), stopAuto('Autoplay zatrzymany.')) : open('autoDlg'));
  $('autoOpts').innerHTML = [10, 25, 50, 100, 0].map(n => `<button data-n="${n}">${n || 'Bez limitu'}</button>`).join('');
  $('autoOpts').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || mode !== 'idle') return;
    $('autoDlg').close();
    auto = +b.dataset.n || Infinity; autoOn = true;
    render(); next(0);
  });
  on('reset', () => open('resetDlg'));
  on('resetYes', () => {
    $('resetDlg').close();
    S.credit = START_CREDIT; S.pending = 0; S.cards = []; lastWin = 0; result = { total: 0, wins: [] };
    save(); say('Saldo odnowione: 100 000 kredytów demo.'); render(); kick();
  });
  document.querySelectorAll('dialog .close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

  // ---------- Test matematyki ----------
  const pct = x => (100 * x).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  let testing = false;
  on('test', () => open('testDlg'));
  on('runTest', () => {
    if (testing) return;
    testing = true;
    const N = 1e6, sim = Engine.simulator(); let done = 0;
    $('runTest').disabled = true; $('testOut').innerHTML = ''; $('testNote').textContent = '';
    const part = () => {
      if (!$('testDlg').open) { testing = false; $('runTest').disabled = false; $('testBar').value = 0; return; }
      sim.run(20000); done += 20000; $('testBar').value = done / N;
      if (done < N) return setTimeout(part);
      const r = sim.result();
      $('testOut').innerHTML = [['Spiny', fmt(r.spins)], ['Postawione (1 kredyt na linię)', fmt(r.bet)], ['Wygrane', fmt(r.won)], ['RTP zmierzone', pct(r.rtp)], ['RTP policzone z taśm', pct(Engine.theoreticalRtp())],
        ['Częstotliwość trafień', pct(r.hit)], ['Odchylenie standardowe', `${r.sd.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} × stawka`], ['Największa wygrana', `${fmt(r.best)} × stawka`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
      $('testNote').textContent = `Gra ma wysoką zmienność, więc nawet milion spinów daje wynik z błędem około ±${(100 * r.margin).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} punktu procentowego. Ryzyko to czyste 50/50 i nie zmienia RTP.`;
      testing = false; $('runTest').disabled = false; $('runTest').textContent = 'Zagraj jeszcze 1 000 000';
    };
    part();
  });

  // ---------- Klawiatura, dźwięk, start ----------
  const modal = () => document.querySelector('dialog[open]');
  addEventListener('keydown', e => {
    if (modal() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { Sound.unlock(); press(); } }
    else if (mode === 'gamble' && e.key === 'ArrowLeft') guess(true);
    else if (mode === 'gamble' && e.key === 'ArrowRight') guess(false);
    else if (e.key === 'm' || e.key === 'M') toggleMute();
  });
  addEventListener('keyup', e => { if (e.code === 'Space' && !modal()) e.preventDefault(); });
  addEventListener('pointerdown', Sound.unlock, true);
  addEventListener('keydown', Sound.unlock, true);

  load(); save();
  Sound.setMuted(S.muted);
  say('Nastaw stawkę i naciśnij Start.');
  render();
  ready.then(() => { resize(); new ResizeObserver(resize).observe($('window')); });
}
