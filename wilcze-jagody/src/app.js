{
  const $ = id => document.getElementById(id);
  const { SYMBOLS, LINES, CHAPTERS, POWERS, PICKS } = Engine;
  const START_CREDIT = 100000, KEY = 'wilcze-jagody-v1', OLD_KEY = 'babciny-kompot-v1', MAX_GAMBLE = 5, MAX_HISTORY = 10;
  const BETS = [1, 2, 5, 10, 20, 40, 80, 100, 200, 500];
  const DENOMS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => n.toLocaleString('pl-PL', { useGrouping: 'always' });
  const money = n => (n * DENOMS[S.denom]).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' DEMO';
  const plural = (n, one, few, many) => n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  const credits = n => `${fmt(n)} ${plural(n, 'kredyt', 'kredyty', 'kredytów')}`;

  // ---------- Stan i zapis ----------
  const S = {
    credit: START_CREDIT, pending: 0, bet: 3, denom: 2, muted: false, cards: [], stops: [3, 8, 15, 20, 30],
    chapter: 0, book: 1, berries: 0, chSpins: 0, chStake: 0, // chStake: suma stawek w rozdziale, z niej średnia do skrzyń
    choose: null, chest: null, seen: false                    // bonusy w toku, wracają po odświeżeniu strony
  };
  const MAX = Number.MAX_SAFE_INTEGER;
  const int = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY)) || {};
      for (const [k, lo, hi] of [['credit', 0, MAX], ['pending', 0, MAX], ['bet', 0, BETS.length - 1], ['denom', 0, DENOMS.length - 1], ['chapter', 0, CHAPTERS.length - 1], ['book', 1, 9999], ['berries', 0, 9999], ['chSpins', 0, MAX], ['chStake', 0, MAX]]) if (int(d[k], lo, hi)) S[k] = d[k];
      S.muted = d.muted === true; S.seen = d.seen === true;
      if (Array.isArray(d.cards)) S.cards = d.cards.filter(c => int(c, 0, 51)).slice(0, MAX_HISTORY);
      if (Array.isArray(d.stops) && d.stops.length === 5 && d.stops.every((p, r) => int(p, 0, Engine.REELS[r].length - 1))) S.stops = d.stops;
      if (d.choose && int(d.choose.bet, 1, 500) && int(d.choose.moons, 3, 5)) S.choose = { bet: d.choose.bet, moons: d.choose.moons };
      const c = d.chest;
      if (c && c.avg > 0 && c.avg <= 2500 && Array.isArray(c.values) && c.values.length === 9 && c.values.every(v => v > 0 && v <= 30) && Array.isArray(c.picked)) S.chest = { avg: c.avg, values: c.values, picked: c.picked.filter(i => int(i, 0, 8)).slice(0, PICKS - 1) };
      // Wygrana czekająca na odbiór w chwili zamknięcia strony nie przepada
      if (!S.choose) { S.credit += S.pending; S.pending = 0; }
    } catch { /* brak dostępu do localStorage: gra działa bez zapisu */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* jw. */ } }

  let mode = 'idle';            // idle | spin | win | gamble | stage (plansza) | free (darmowe spiny)
  let result = { total: 0, wins: [] };
  let lastWin = 0, step = 0, revealing = false;
  let feature = null;           // trwające darmowe spiny: { power, list, total, at, won }
  let view = { stops: null, howl: -1 }; // co widać na bębnach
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
  const sprites = {}, shade = {};
  let reels = S.stops.map(() => null), spinning = false, banner = null;
  let drops = [], winAt = 0, last = 0, running = false;

  function resize() {
    const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    W = r.width; H = r.height; cw = W / 5; ch = H / 3;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
    const grad = (...c) => { const g = cx.createLinearGradient(0, 0, 0, H); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
    shade.reel = grad('#03070e', '#10283f', '#12304a', '#10283f', '#03070e');
    shade.free = grad('#021010', '#0a4a48', '#0d5c55', '#0a4a48', '#021010');
    shade.wolf = grad('#0a2c4a', '#1d6fa0', '#0a2c4a');
    shade.rail = grad('#7a4a0c', '#ffe08a', '#b9791a', '#ffe08a', '#7a4a0c');
    const size = Math.min(cw, ch) * 0.94;
    for (const k in art) {
      const c = sprites[k] = document.createElement('canvas');
      c.width = c.height = Math.round(size * d); c.size = size;
      c.getContext('2d').drawImage(art[k], 0, 0, c.width, c.height);
    }
    kick();
  }
  const symAt = (v, r, i) => i >= 0 && i < 3 && r === v.howl ? 'W' : Engine.symbolAt(r, v.stops[r] + i);
  const settled = r => ({ list: [-1, 0, 1, 2, 3].map(i => symAt(view, r, i)), off: 0, done: true });

  function startReels(next) {
    const now = performance.now(), from = view, quick = mode === 'free' ? 0.72 : 1;
    view = { stops: next.stops, howl: next.howl, moons: next.stops.map((_, r) => [0, 1, 2].some(i => symAt(next, r, i) === 'K')) };
    let wait = 0, seen = 0;
    reels = view.stops.map((p, r) => {
      const tense = seen >= 2 && r > 1; // dwa księżyce już są: kolejne bębny kręcą się dłużej
      if (tense) wait += 650;
      seen += view.moons[r];
      const n = 14 + r * 6 + Math.round(wait / 45), list = [];
      for (let i = -1; i < n; i++) list.push(i < 3 ? symAt(view, r, i) : Engine.symbolAt(r, p + i));
      for (let i = 0; i < 4; i++) list.push(symAt(from, r, i));
      // list[1..3] to wynik, list[n+1..n+3] to obecny widok; przesuwamy się od n do 0
      return { list, off: n, n, t0: now, dur: calm ? 120 + r * 60 : (600 + r * 230) * quick + wait, done: false, fast: false, tense };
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
    if (!result.wins.length || spinning || mode === 'gamble') return [];
    const n = Math.floor((now - winAt) / 1200);
    return n < 1 || result.wins.length === 1 ? result.wins : [result.wins[(n - 1) % result.wins.length]];
  }
  const centre = (reel, row) => [(reel + 0.5) * cw, (row + 0.5) * ch];

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    let busy = false;
    const shown = shownWins(now), lit = new Set(shown.flatMap(w => w.cells.map(c => c.join())));
    cx.fillStyle = '#06101c'; cx.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) {
      const q = reels[r] || (reels[r] = settled(r));
      if (!q.done) {
        const t = (now - q.t0) / q.dur;
        q.off = q.n * (1 - ease(t));
        if (t >= 1) { reels[r] = settled(r); stopped(r); } else busy = true;
      }
      const { list, off } = reels[r], top = Math.floor(off), x = r * cw;
      const wolves = r === view.howl && reels[r].done;
      cx.fillStyle = wolves ? shade.wolf : feature ? shade.free : shade.reel; cx.fillRect(x, 0, cw, H);
      if (q.tense && !reels[r].done && reels.slice(0, r).every(z => z.done)) { cx.fillStyle = `rgba(255,194,46,${0.16 + 0.1 * Math.sin(now / 70)})`; cx.fillRect(x, 0, cw, H); }
      for (let i = -1; i <= 3; i++) {
        const s = list[top + i + 1], sp = sprites[s];
        if (!sp) continue;
        const on = lit.has(`${r},${i}`), dim = lit.size && !on;
        const [mx, y0] = centre(r, i), my = y0 + (top - off) * ch;
        if (on) { cx.fillStyle = '#16506a'; cx.beginPath(); cx.roundRect(x + 5, i * ch + 4, cw - 10, ch - 8, 10); cx.fill(); }
        cx.save(); cx.translate(mx, my);
        if (on && !calm) { const a = (now - winAt) / 1000; cx.rotate(Math.sin(a * 9 + r) * 0.07); const k = 1 + 0.06 * Math.sin(a * 6); cx.scale(k, k); }
        cx.globalAlpha = dim ? 0.3 : 1;
        cx.drawImage(sp, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
        cx.restore();
      }
    }
    // złote szyny między bębnami
    for (let r = 1; r < 5; r++) { cx.fillStyle = shade.rail; cx.fillRect(r * cw - 3, 0, 6, H); }
    if (view.howl >= 0 && reels[view.howl].done) { cx.strokeStyle = '#25e6c8'; cx.lineWidth = 4; cx.strokeRect(view.howl * cw + 3, 2, cw - 6, H - 4); }
    for (const w of shown) drawLine(w);
    drops = drops.filter(d => (d.life -= dt) > 0);
    for (const d of drops) {
      d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      cx.globalAlpha = Math.min(1, d.life * 2); cx.fillStyle = d.c; cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, 7); cx.fill();
    }
    cx.globalAlpha = 1;
    if (banner) { drawBanner(now); busy = true; }
    tags(shown);
    return busy || drops.length || (result.wins.length && !spinning && mode !== 'gamble' && mode !== 'stage');
  }
  function drawLine(w) {
    if (w.line < 0) return;
    const { rows, color } = LINES[w.line], pts = rows.map((row, r) => centre(r, row));
    pts.unshift([0, pts[0][1]]); pts.push([W, pts[4 + 1][1]]);
    cx.shadowColor = color; cx.shadowBlur = 14;
    for (const [c, width] of [[color, 6], ['#fff', 2]]) {
      cx.strokeStyle = c; cx.lineWidth = width; cx.lineJoin = 'round';
      cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    }
    cx.strokeStyle = color; cx.lineWidth = 3;
    for (const [r, row] of w.cells) { cx.beginPath(); cx.roundRect(r * cw + 6, row * ch + 5, cw - 12, ch - 10, 10); cx.stroke(); }
    cx.shadowBlur = 0;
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
    const cols = ['#ffc22e', '#25e6c8', '#ff4f9a', '#9dff3b', '#fff'];
    for (const [r, row] of cells) for (let i = 0; i < n; i++) {
      const [x, y] = centre(r, row);
      drops.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 260, r: 2 + Math.random() * 5, life: 0.6 + Math.random() * 0.6, c: cols[i % 5] });
    }
  }
  function flyBerries() { // jagody z bębnów lecą do paska rozdziału
    if (calm) return;
    view.stops.forEach((p, r) => { for (let i = 0; i < 3; i++) if (Engine.symbolAt(r, p + i) === 'B') {
      const [x, y] = centre(r, i);
      for (let k = 0; k < 5; k++) drops.push({ x, y, vx: (W * 0.6 - x) * 1.1 + k * 12, vy: -560 - Math.random() * 120, r: 3 + k * 0.6, life: 0.75, c: k % 2 ? '#9cb8ff' : '#3a5bff' });
    } });
  }
  function drawBanner(now) { // duża wygrana na środku bębnów
    const t = (now - banner.t0) / banner.ms;
    if (t >= 1) { banner = null; return; }
    const a = Math.min(1, t * 8, (1 - t) * 5), k = calm ? 1 : 1 + 0.25 * Math.max(0, 1 - t * 8);
    cx.save(); cx.globalAlpha = a; cx.fillStyle = 'rgba(2,8,14,.78)'; cx.fillRect(0, H * 0.28, W, H * 0.44);
    cx.translate(W / 2, H / 2); cx.scale(k, k); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillStyle = '#25e6c8'; cx.font = `800 ${H * 0.13}px "Grenze Gotisch"`; cx.fillText(banner.title, 0, -H * 0.1, W * 0.92);
    cx.fillStyle = '#ffc22e'; cx.font = `800 ${H * 0.2}px "Barlow Semi Condensed"`; cx.fillText(fmt(Math.round(banner.amount * Math.min(1, t * 1.8))), 0, H * 0.085, W * 0.92);
    cx.restore();
  }
  function frame(now) { if (draw(now)) requestAnimationFrame(frame); else running = false; }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  // ---------- Przebieg gry ----------
  function say(text, good) { $('msg').textContent = text; $('msg').classList.toggle('good', !!good); }

  function press() { // Start i spacja
    if (revealing) return;
    if (mode === 'stage') return stage.go && stage.go();
    if (spinning) return hurry();
    if (mode === 'free') return;
    if (mode === 'win' || mode === 'gamble') return collect();
    spin();
  }
  function spin() {
    clearTimeout(timer);
    if (S.credit < totalBet()) {
      auto = 0;
      say(S.credit >= LINES.length ? 'Za mało kredytów na tę stawkę. Zmniejsz ją przyciskiem −.' : 'Kredyty się skończyły. Zresetuj grę, żeby grać dalej.');
      return render();
    }
    S.credit -= totalBet(); S.chStake += totalBet(); S.chSpins++;
    result = Engine.play(lineBet());
    S.stops = result.stops; S.pending = result.total; S.berries += result.berries;
    feature = null;
    if (result.moons >= 3) {
      const power = CHAPTERS[S.chapter].power;
      if (power === null) S.choose = { bet: lineBet(), moons: result.moons };
      else drawFree(power, lineBet(), result.moons);
    }
    save(); // wynik razem z darmowymi spinami jest zapisany, zanim bębny staną
    if (auto) auto--;
    mode = 'spin'; spinning = true; lastWin = 0; step = 0; drops = []; banner = null;
    say(result.howl >= 0 ? `Wilk wyje! Bęben ${result.howl + 1} zamienia się w wilki.` : autoOn ? `Autoplay: ${auto === Infinity ? 'bez limitu' : 'zostało ' + auto}` : 'Las patrzy…', result.howl >= 0);
    if (result.howl >= 0) Sound.howl();
    Sound.spin();
    startReels(result);
    render();
  }
  function stopped(r) {
    Sound.reelStop(r);
    const moons = view.moons.slice(0, r + 1).filter(Boolean).length;
    if (view.moons[r] && moons + (4 - r) >= 3) Sound.moon(moons);
    if (r === 4) { Sound.stopRattle(); spinning = false; timer = setTimeout(mode === 'free' ? finishFree : finish, 120); }
  }
  function celebrate(total, wins) { // zwraca czas potrzebny na pokazanie wygranej
    const ratio = total / (feature ? feature.bet * LINES.length : totalBet());
    Sound.win(ratio);
    const seen = new Map(wins.flatMap(w => w.cells).map(c => [c.join(), c]));
    splash([...seen.values()], ratio >= 10 ? 20 : 8);
    if (ratio < 15) return ratio >= 5 ? 1700 : 1100;
    banner = { title: ratio >= 150 ? 'Wilcza wygrana!' : ratio >= 50 ? 'Ogromna wygrana!' : 'Duża wygrana!', amount: total, t0: performance.now(), ms: 2600 };
    return 2900;
  }
  function finish() {
    winAt = performance.now();
    if (result.berries) { flyBerries(); Sound.berry(); bump(); }
    const bonus = result.moons >= 3;
    if (!result.total) {
      mode = 'idle';
      say(result.berries ? `Bez wygranej, ale masz ${result.berries} ${plural(result.berries, 'jagodę', 'jagody', 'jagód')} do rozdziału.` : 'Tym razem nic. Zakręć jeszcze raz.');
      return settle(350);
    }
    lastWin = result.total;
    const ms = celebrate(result.total, result.wins);
    if (bonus) {
      mode = 'spin'; revealing = true; // księżyce chwilę świecą, potem plansza darmowych spinów
      say(`${result.moons} księżyce! Zaczyna się noc darmowych spinów.`.replace('5 księżyce', '5 księżyców'), true);
      render(); kick();
      timer = setTimeout(() => { revealing = false; openFree(); }, Math.max(1800, ms));
      return;
    }
    mode = 'win';
    say(describe(result, totalBet()), true);
    countUp(result.total, ms * 0.7);
    if (autoOn) next(ms + 500);
    render(); kick();
  }
  function describe(r, bet) {
    const head = r.total >= bet * 50 ? 'Skarb wilka!' : r.total >= bet * 10 ? 'Gruby łup!' : 'Wygrana!';
    if (r.wins.length > 1) return `${head} ${credits(r.total)} za ${r.wins.length} ${plural(r.wins.length, 'układ', 'układy', 'układów')}`;
    const w = r.wins[0];
    return `${head} ${SYMBOLS[w.sym].name} × ${w.count}${w.line < 0 ? '' : `, linia ${w.line + 1}`}: ${credits(w.amount)}`;
  }

  // ---------- Plansze: historia, darmowe spiny, skrzynie ----------
  const stage = { go: null };
  function show({ kick, title, text = '', html = '', button, go = null, scene = S.chapter, auto: ms }) {
    clearTimeout(timer);
    mode = 'stage'; stage.go = go && (() => { stage.go = null; go(); });
    $('stArt').innerHTML = SCENES[scene]; $('stKick').textContent = kick; $('stTitle').textContent = title;
    $('stText').textContent = text; $('stText').hidden = !text; $('stMain').innerHTML = html;
    $('stGo').hidden = !go; $('stGo').textContent = button || 'Dalej';
    $('stage').hidden = false; $('game').inert = true;
    render();
    (go ? $('stGo') : $('stTitle')).focus({ preventScroll: true });
    if (autoOn && go) timer = setTimeout(() => autoOn && stage.go && stage.go(), ms || 2200);
  }
  function hide() { $('stage').hidden = true; $('game').inert = false; stage.go = null; $('start').focus({ preventScroll: true }); }

  function drawFree(power, bet, moons) { // losuje całe darmowe spiny i od razu dopisuje wygraną
    const f = Engine.freeSpins(bet, power, moons);
    feature = { power, bet, list: f.list, total: f.total, at: -1, won: 0, planned: POWERS[power].spins[moons - 3] };
    S.pending += f.total; S.choose = null;
  }
  function openFree() {
    if (S.choose) {
      const k = S.choose.moons - 3;
      show({ kick: 'Pełnia, darmowe spiny', title: 'Wybierz moc', text: 'Każda jest średnio warta tyle samo. Różnią się tym, jak bardzo ryzykujesz.',
        html: `<div id="powers">${POWER_TEXT.map((p, i) => `<button data-p="${i}"><strong>${p.name}</strong>${POWERS[i].spins[k]} ${plural(POWERS[i].spins[k], 'spin', 'spiny', 'spinów')}<small>${p.text}</small></button>`).join('')}</div>` });
      const choose = i => { if (!S.choose) return; drawFree(i, S.choose.bet, S.choose.moons); save(); Sound.fanfare(); beginFree(); };
      $('powers').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.p); });
      if (autoOn) timer = setTimeout(() => autoOn && choose(Engine.randomInt(POWERS.length)), 2500);
      return;
    }
    const p = POWER_TEXT[feature.power], n = feature.planned;
    Sound.fanfare();
    show({ kick: 'Pełnia, darmowe spiny', title: p.name, text: p.text + '.', html: `<div class="total">${n} ${plural(n, 'spin', 'spiny', 'spinów')}</div>`, button: 'Zaczynamy', go: beginFree });
  }
  function beginFree() {
    hide(); mode = 'free'; result = { total: 0, wins: [] };
    Sound.drive(true); nextFree();
  }
  function nextFree() {
    const f = feature;
    if (++f.at >= f.list.length) return endFree();
    result = f.list[f.at]; spinning = true; drops = []; banner = null;
    say(result.howl >= 0 ? `Wilk wyje! Bęben ${result.howl + 1} zamienia się w wilki.` : `Darmowy spin ${f.at + 1} z ${f.planned}`, result.howl >= 0);
    if (result.howl >= 0) Sound.howl();
    Sound.spin(); startReels(result); render();
  }
  function finishFree() {
    const f = feature;
    winAt = performance.now();
    let ms = 300;
    if (result.total) { f.won += result.total; ms = celebrate(result.total, result.wins); say(describe(result, f.bet * LINES.length), true); }
    if (result.more) { f.planned += result.more; Sound.moon(3); say(`Kolejne księżyce! +${result.more} ${plural(result.more, 'spin', 'spiny', 'spinów')}`, true); ms = Math.max(ms, 1500); }
    render(); kick();
    timer = setTimeout(nextFree, ms);
  }
  function endFree() {
    Sound.drive(false);
    const total = feature.total;
    if (total) Sound.fanfare();
    show({ kick: POWER_TEXT[feature.power].name, title: 'Koniec darmowych spinów', text: total ? 'Tyle przyniosła ta noc:' : 'Tym razem las nic nie oddał.', html: `<div class="total">${fmt(total)}</div>`, button: 'Dalej', go: () => {
      hide(); feature = null; view = { stops: S.stops, howl: -1, moons: [] }; reels = S.stops.map(() => null);
      result = { total: 0, wins: [] }; lastWin = S.pending; mode = 'win';
      say(`Razem do odebrania: ${credits(S.pending)}`, true);
      if (autoOn) next(900);
      render(); kick();
    } });
  }

  // Wspólny koniec każdej rundy: najpierw skrzynie za ukończony rozdział, potem autoplay lub czekanie
  function settle(ms) {
    if (!S.chest && S.berries >= CHAPTERS[S.chapter].goal) {
      S.berries -= CHAPTERS[S.chapter].goal;
      S.chest = { avg: S.chStake / Math.max(1, S.chSpins), values: Engine.chests(S.chapter), picked: [] };
      S.chSpins = S.chStake = 0;
      save();
    }
    if (S.chest) {
      mode = 'idle'; revealing = true; render(); kick();
      timer = setTimeout(() => { revealing = false; openChests(); }, 700);
      return;
    }
    if (autoOn) next(ms);
    render(); kick();
  }
  const chestSvg = open => `<svg viewBox="0 0 80 74" aria-hidden="true"><path d="M8 34h64v34q0 4-4 4H12q-4 0-4-4z" fill="#7a4210" stroke="#ffc22e" stroke-width="3"/><path d="M24 34v38M56 34v38" stroke="#ffc22e" stroke-width="4"/>${open ? '<path d="M10 34Q12 20 22 24L70 10Q76 20 72 34Z" fill="#021018" stroke="#ffc22e" stroke-width="3"/><g fill="#6f8dff"><circle cx="26" cy="31" r="7"/><circle cx="40" cy="28" r="8"/><circle cx="54" cy="30" r="7"/></g><path d="M8 36h64" stroke="#ffc22e" stroke-width="4"/>' : '<path d="M8 34Q8 10 30 10H50Q72 10 72 34Z" fill="#a35c18" stroke="#ffc22e" stroke-width="3"/><path d="M24 12v22M56 12v22" stroke="#ffc22e" stroke-width="4"/><rect x="32" y="27" width="16" height="17" rx="3" fill="#ffc22e"/><path d="M40 33v6" stroke="#3a1c04" stroke-width="4" stroke-linecap="round"/>'}</svg>`;
  function openChests() {
    const c = S.chest, left = () => PICKS - c.picked.length, worth = i => (c.values[i] * c.avg).toLocaleString('pl-PL', { maximumFractionDigits: 1, useGrouping: 'always' });
    const prize = () => Math.round(c.avg * c.picked.reduce((a, i) => a + c.values[i], 0));
    Sound.fanfare();
    show({ kick: `Rozdział ${S.chapter + 1} ukończony`, title: 'Skrzynie wilka', text: 'x', html: `<div id="chests">${c.values.map((_, i) => `<button data-i="${i}"></button>`).join('')}</div>` });
    const paint = end => {
      $('stText').textContent = end ? `Łup z rozdziału: ${credits(prize())}` : `Otwórz ${left()} ${left() === 1 ? 'skrzynię' : 'skrzynie'}. Nagrody liczą się od Twojej średniej stawki z rozdziału (${c.avg.toLocaleString('pl-PL', { maximumFractionDigits: 1 })}).`;
      document.querySelectorAll('#chests button').forEach((b, i) => {
        const open = c.picked.includes(i);
        b.className = open ? 'open' : end ? 'rest' : ''; b.disabled = open || !!end;
        b.innerHTML = chestSvg(open || end) + `<span>${open || end ? worth(i) : ''}</span>`;
        b.setAttribute('aria-label', open || end ? `Skrzynia ${i + 1}: ${worth(i)}` : `Otwórz skrzynię ${i + 1}`);
      });
    };
    const robot = () => { if (autoOn) timer = setTimeout(() => { if (!autoOn || S.chest !== c) return; const free = c.values.map((_, i) => i).filter(i => !c.picked.includes(i)); pick(free[Engine.randomInt(free.length)]); }, 900); };
    const pick = i => {
      if (S.chest !== c || c.picked.includes(i)) return;
      c.picked.push(i);
      Sound.chest(c.values[i] === Math.max(...c.values));
      if (left()) { save(); paint(); return robot(); }
      const done = prize();
      S.credit += done; S.chest = null;
      if (++S.chapter === CHAPTERS.length) { S.chapter = 0; S.book++; }
      save(); paint(true); render();
      lastWin = done;
      stage.go = () => { stage.go = null; openStory(); };
      $('stGo').hidden = false; $('stGo').textContent = 'Następny rozdział'; $('stGo').focus({ preventScroll: true });
      if (autoOn) timer = setTimeout(() => autoOn && stage.go && stage.go(), 2600);
    };
    $('chests').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
    paint(); robot();
  }
  const powerOf = c => CHAPTERS[c].power === null ? { name: 'Wybór mocy', text: 'Sam wybierasz jedną z czterech mocy' } : POWER_TEXT[CHAPTERS[c].power];
  const chapterNo = () => `${S.book > 1 ? `Księga ${S.book}, ` : ''}${S.book > 1 ? 'rozdział' : 'Rozdział'} ${S.chapter + 1}`;
  function openStory() {
    S.seen = true; save(); paintScene();
    const p = powerOf(S.chapter);
    show({ kick: chapterNo(), title: STORY[S.chapter].name, text: STORY[S.chapter].text,
      html: `<p>Zbierz ${CHAPTERS[S.chapter].goal} jagód. Darmowe spiny: <b>${p.name}</b>. ${p.text}.</p>`, button: 'Graj', auto: 3500,
      go: () => { hide(); mode = 'idle'; result = { total: 0, wins: [] }; say('Nastaw stawkę i naciśnij Start.'); settle(400); } });
  }
  let sceneNow = -1;
  function paintScene() { if (sceneNow !== S.chapter) { sceneNow = S.chapter; $('scene').innerHTML = SCENES[S.chapter]; } }
  function bump() { $('qBar').classList.add('bump'); setTimeout(() => $('qBar').classList.remove('bump'), 500); quest(); }
  function quest() {
    const goal = CHAPTERS[S.chapter].goal, n = Math.min(goal, S.berries);
    $('qNum').textContent = chapterNo(); $('qName').textContent = STORY[S.chapter].name;
    $('qFill').style.width = 100 * n / goal + '%'; $('qText').textContent = `${n} / ${goal} jagód`;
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
    say(`Odebrano ${credits(n)}.`);
    settle(250);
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
    if (mode === 'idle' && !revealing || mode === 'win' || mode === 'stage') clearTimeout(timer); // w innych trybach timer dokańcza wynik
    if (text && mode === 'idle') say(text);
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
      if (!hit) { mode = 'idle'; step = 0; result = { total: 0, wins: [] }; return settle(0); } else if (step >= MAX_GAMBLE) return collect(); else backCard();
      render(); kick();
    }, hit ? 1100 : 1500);
  }

  // ---------- Interfejs ----------
  const paysHtml = (k, hit = 0) => SYMBOLS[k].pay.map((m, i) => m ? `<i class="${hit === i + 1 ? 'on' : ''}">${i + 1}×</i><b class="${hit === i + 1 ? 'on' : ''}">${fmt(m * (SYMBOLS[k].scatter ? totalBet() : lineBet()))}</b>` : '').reverse().join('');
  let sideKey = '';
  function render() {
    const busy = mode !== 'idle' || autoOn || revealing;
    $('credit').textContent = fmt(S.credit); $('creditDemo').textContent = money(S.credit);
    const won = feature && mode !== 'spin' ? feature.won : mode === 'spin' && !revealing ? 0 : lastWin;
    $('won').textContent = fmt(won); $('wonDemo').textContent = money(won);
    $('lineBet').textContent = fmt(lineBet()); $('bet').textContent = fmt(totalBet()); $('betDemo').textContent = money(totalBet());
    $('denom').textContent = DENOMS[S.denom].toLocaleString('pl-PL', { minimumFractionDigits: 2 });
    $('betDown').disabled = busy || S.bet === 0; $('betUp').disabled = busy || S.bet === BETS.length - 1;
    $('denDown').disabled = busy || S.denom === 0; $('denUp').disabled = busy || S.denom === DENOMS.length - 1;
    const canRisk = mode === 'win' && !autoOn;
    $('risk').disabled = !canRisk; $('risk').classList.toggle('ready', canRisk);
    $('auto').textContent = autoOn ? 'Zatrzymaj' : 'Autoplay'; $('auto').classList.toggle('on', autoOn);
    $('auto').disabled = !autoOn && busy;
    $('start').textContent = spinning ? 'Stop' : mode === 'win' || mode === 'gamble' ? 'Odbierz' : 'Start';
    $('start').disabled = revealing || (mode === 'free' && !spinning);
    if (mode !== 'spin' || revealing) quest(); // pasek rośnie dopiero, gdy bębny staną
    $('quest').hidden = !!feature && mode === 'free'; $('freeHud').hidden = !$('quest').hidden;
    $('cabinet').classList.toggle('free', mode === 'free');
    if (mode === 'free') { $('fName').textContent = POWER_TEXT[feature.power].name; $('fSpin').textContent = `${Math.min(feature.at + 1, feature.planned)} / ${feature.planned}`; $('fMult').textContent = '×' + result.mult; $('fWon').textContent = fmt(feature.won); }
    $('reset').disabled = busy; $('test').disabled = busy;
    $('gamble').hidden = mode !== 'gamble';
    if (mode === 'gamble') {
      $('gStake').textContent = fmt(S.pending); $('gPrize').textContent = fmt(S.pending * 2);
      $('red').disabled = $('black').disabled = revealing;
      $('cards').innerHTML = S.cards.map(c => `<li class="${isRed(c) ? 'red' : ''}">${face(c)}</li>`).join('') || 'jeszcze żadnej';
    }
    const hits = {};
    if (mode === 'win' || (mode === 'free' && !spinning)) for (const w of result.wins) hits[w.sym] = Math.max(hits[w.sym] || 0, w.count);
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
    if (mode !== 'idle' || autoOn || revealing) return;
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
    $('lineGrid').innerHTML = LINES.map((l, i) => `<div><svg viewBox="0 0 100 60" role="img" aria-label="Przebieg linii ${i + 1}">${[0, 1, 2, 3, 4].map(r => [0, 1, 2].map(y => `<rect x="${r * 20 + 1}" y="${y * 20 + 1}" width="18" height="18" rx="4" fill="${l.rows[r] === y ? l.color : '#17324a'}"/>`).join('')).join('')}</svg><span>${i + 1}</span></div>`).join('');
    $('bonusList').innerHTML = [
      'Księżyc płaci za 3, 4 lub 5 sztuk w dowolnym miejscu, mnożąc całą stawkę, i uruchamia darmowe spiny z mocą obecnego rozdziału. Trzy księżyce w trakcie darmowych spinów dokładają kolejne.',
      `Wycie wilka trafia się średnio raz na ${Math.round(Engine.HOWL)} spinów: cały bęben 2, 3 lub 4 zamienia się w wilki, które zastępują wtedy każdy owoc oprócz księżyca.`,
      `Skrzynie czekają na końcu rozdziału. Otwierasz ${PICKS} z 9, a nagrody rosną z numerem rozdziału i liczą się od średniej stawki, za którą go przechodzisz.`
    ].map(t => `<li>${t}</li>`).join('');
    $('powerGrid').innerHTML = POWER_TEXT.map((p, i) => `<div><strong>${p.name}</strong>${CHAPTERS.findIndex(c => c.power === i) === S.chapter ? ' (teraz)' : ''}<br>${p.text}<span>${POWERS[i].spins.join(', ')} spinów za 3, 4, 5 księżyców, dokładka +${POWERS[i].more}</span></div>`).join('');
    open('payDlg');
  });
  on('auto', () => autoOn ? (Sound.click(), stopAuto('Autoplay zatrzymany.')) : open('autoDlg'));
  $('autoOpts').innerHTML = [10, 25, 50, 100, 0].map(n => `<button data-n="${n}">${n || 'Bez limitu'}</button>`).join('');
  $('autoOpts').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || mode !== 'idle' || revealing) return;
    $('autoDlg').close();
    auto = +b.dataset.n || Infinity; autoOn = true;
    render(); next(0);
  });
  const openMap = () => {
    $('mapList').innerHTML = STORY.map((c, i) => { const p = powerOf(i), now = i === S.chapter;
      return `<li class="${now ? 'now' : i > S.chapter && S.book === 1 ? 'far' : ''}"><div>${SCENES[i].replaceAll('id="s"', `id="m${i}"`).replaceAll('url(#s)', `url(#m${i})`)}</div><div><small>${now ? `Tu jesteś: ${Math.min(S.berries, CHAPTERS[i].goal)} / ${CHAPTERS[i].goal} jagód` : i < S.chapter || S.book > 1 ? 'Ukończony' : `Przed Tobą, ${CHAPTERS[i].goal} jagód`}</small><strong>${i + 1}. ${c.name}</strong><p>${now || i < S.chapter || S.book > 1 ? c.text + ' ' : ''}<b>${p.name}:</b> ${p.text.toLowerCase()}.</p></div></li>`; }).join('');
    open('mapDlg');
  };
  on('map', openMap); on('chaptersBtn', openMap);
  on('stGo', () => stage.go && stage.go());
  on('reset', () => { $('resetStory').checked = false; open('resetDlg'); });
  on('resetYes', () => {
    $('resetDlg').close();
    S.credit = START_CREDIT; S.pending = 0; S.cards = []; lastWin = 0; result = { total: 0, wins: [] };
    const story = $('resetStory').checked;
    if (story) { S.chapter = S.berries = S.chSpins = S.chStake = 0; S.book = 1; }
    save(); say('Saldo odnowione: 100 000 kredytów demo.'); render(); kick();
    if (story) openStory();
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
      const t = Engine.theory(), every = n => 'co ' + Math.round(r.spins / n).toLocaleString('pl-PL') + ' spinów';
      $('testOut').innerHTML = [['Płatne spiny', fmt(r.spins)], ['RTP zmierzone', pct(r.rtp)], ['RTP policzone z taśm', pct(t.rtp)], ['w tym linie i księżyce', pct(t.lines + t.moons)], ['w tym darmowe spiny', pct(t.free)], ['w tym skrzynie', pct(t.chest)],
        ['Częstotliwość trafień', pct(r.hit)], ['Darmowe spiny', every(r.free)], ['Wycie wilka', every(r.howls)], ['Ukończone rozdziały', fmt(r.chapters)],
        ['Odchylenie standardowe', `${r.sd.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} × stawka`], ['Największa wygrana', `${fmt(Math.round(r.best))} × stawka`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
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
  view = { stops: S.stops, howl: -1, moons: [] };
  Sound.setMuted(S.muted);
  paintScene();
  say('Nastaw stawkę i naciśnij Start.');
  render();
  if (S.choose) openFree(); else if (S.chest) openChests(); else if (!S.seen) openStory(); else settle(0);
  ready.then(() => { resize(); new ResizeObserver(resize).observe($('window')); });
}
