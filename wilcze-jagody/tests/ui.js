// node tests/ui.js [katalog na zrzuty]  (wymaga Playwright): gra w przeglądarce, scenariusze równolegle
const assert = require('assert'), path = require('path'), { chromium } = require('playwright');
const url = 'file://' + path.join(__dirname, '../index.html'), KEY = 'wilcze-jagody-v1', shots = process.argv[2];

async function open(b, save = { seen: true }, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...opt }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [opt.key || KEY, save]);
  if (opt.key) await p.evaluate(k => localStorage.removeItem(k), KEY);
  const t = {
    p, errs,
    reload: async () => { await p.goto(url); await p.waitForSelector('#side li', { state: 'attached' }); },
    num: async id => +(await p.textContent(id)).replace(/\D/g, ''),
    saved: () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY),
    start: txt => p.waitForFunction(x => { const s = document.getElementById('start'); return s.textContent === x && !s.disabled && document.getElementById('stage').hidden; }, txt),
    stage: txt => p.waitForFunction(x => !document.getElementById('stage').hidden && document.getElementById('stTitle').textContent.includes(x), txt),
    // Wymuszony wynik: pierwszy prawdziwy spin spełniający warunek
    rig: cond => p.evaluate(c => { const real = Engine.__play = Engine.__play || Engine.play, ok = eval(c); Engine.play = bet => { for (;;) { const r = real(bet); if (ok(r)) return r; } }; }, cond),
    spin: async () => { await p.click('#start'); await p.click('#start', { timeout: 400 }).catch(() => {}); },
    shot: async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); }
  };
  await t.reload();
  return t;
}
const LOSE = 'r => !r.total && !r.berries', WIN = 'r => r.total > 0 && r.moons < 3', BONUS = 'r => r.moons === 3';

const cases = {
  async podstawy(b) {
    const t = await open(b), { p, num } = t;
    assert.equal(await num('#credit'), 100000);
    await t.rig(LOSE); await p.keyboard.press('Space'); await p.keyboard.press('Space'); await t.start('Start');
    assert.equal(await num('#credit'), 99950);
    await t.rig(WIN); await p.keyboard.press('Space'); await t.start('Odbierz');
    let s = await t.saved(); assert(s.pending > 0); assert.equal(s.credit, 99900);
    await p.keyboard.press('Space'); assert.equal(await num('#credit'), 99900 + s.pending);
    await p.click('#start'); s = await t.saved(); await t.reload();              // nieodebrana wygrana nie przepada
    assert.equal(await num('#credit'), s.credit + s.pending);
    await p.click('#betUp'); assert.equal(await num('#bet'), 100);
    await p.click('#paytable'); assert((await p.textContent('#payGrid')).replace(/\s/g, '').includes('40000')); await p.click('#payDlg .close');
    await p.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.credit = 7; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
    await t.reload(); await p.click('#start'); assert.match(await p.textContent('#msg'), /Za mało/);
    await p.click('#mute'); await t.reload(); assert.equal(await p.getAttribute('#mute', 'aria-pressed'), 'true');
    await p.click('#reset'); await p.click('#resetYes'); assert.equal(await num('#credit'), 100000);
    return t;
  },
  async ryzyko(b) {
    const t = await open(b), { p, num } = t;
    await t.rig(WIN); await p.click('#start'); await t.start('Odbierz');
    let s = await t.saved(); await p.evaluate(() => { Engine.randomInt = () => 0; });
    await p.click('#risk'); await t.shot('ryzyko');
    for (let i = 0; i < 5; i++) await p.click('#red');
    await t.start('Start'); assert.equal(await num('#credit'), s.credit + s.pending * 32);
    await p.click('#start'); await t.start('Odbierz');
    s = await t.saved(); await p.click('#risk'); await p.click('#black'); await t.start('Start');
    assert.equal(await num('#credit'), s.credit); assert.equal(await num('#won'), 0); assert.equal((await t.saved()).cards.length, 6);
    return t;
  },
  async darmoweSpiny(b) { // pełne animacje
    const t = await open(b, { seen: true }, { reducedMotion: 'no-preference' }), { p, num } = t;
    await t.rig(BONUS); await p.click('#start'); const s = await t.saved();
    await t.stage('Podwójny łup'); await t.shot('pelnia');
    await p.keyboard.press('Space'); await p.waitForTimeout(1900); await t.shot('darmowe');
    const end = p.waitForFunction(() => document.getElementById('stTitle').textContent.includes('Koniec'), null, { timeout: 80000 });
    let done = false; end.then(() => { done = true; }, () => { done = true; });
    while (!done) { await p.keyboard.press('KeyX'); await p.evaluate(() => { const s = document.getElementById('start'); if (s.textContent === 'Stop' && !s.disabled) s.click(); }); await p.waitForTimeout(120); }
    await end; await p.click('#stGo'); await t.start('Odbierz');
    assert.equal(await num('#won'), s.pending); await p.click('#start');
    assert.equal(await num('#credit'), s.credit + s.pending);
    return t;
  },
  async wyborMocy(b) { // rozdział 5, wybór przeżywa odświeżenie
    const t = await open(b, { seen: true, chapter: 4, berries: 10 }), { p, num } = t;
    await t.rig(BONUS); await p.click('#start'); await t.stage('Wybierz moc'); await t.shot('wybor');
    const s = await t.saved(); await t.reload(); await t.stage('Wybierz moc');
    await p.click('#powers [data-p="2"]'); const f = await t.saved();
    assert(f.pending >= s.pending && !f.choose); await t.reload();                 // przerwane darmowe spiny: łup trafia na saldo
    assert.equal(await num('#credit'), f.credit + f.pending);
    return t;
  },
  async skrzynie(b) {
    const t = await open(b, { seen: true, berries: 99, chSpins: 9, chStake: 9 * 50 }), { p, num } = t;
    await t.rig('r => !r.total && r.berries === 3'); await p.click('#start'); await t.stage('Skrzynie');
    await p.click('#chests [data-i="0"]'); await p.click('#chests [data-i="4"]'); await t.shot('skrzynie');
    const s = await t.saved(); assert.deepEqual([s.chest.avg, s.chest.picked, s.berries], [50, [0, 4], 2]);
    await t.reload(); await t.stage('Skrzynie'); await p.click('#chests [data-i="8"]');
    const prize = Math.round(50 * [0, 4, 8].reduce((a, i) => a + s.chest.values[i], 0)), e = await t.saved();
    assert.equal(e.credit, s.credit + prize); assert.equal(e.chapter, 1); assert.equal(e.chest, null);
    await p.click('#stGo'); await t.stage('Mokradła'); await p.click('#stGo'); await t.start('Start');
    assert.equal(await num('#credit'), e.credit); assert.match(await p.textContent('#qText'), /^2 \/ 200/); await t.shot('mokradla');
    await p.click('#chaptersBtn'); await p.waitForTimeout(150); await t.shot('mapa');
    return t;
  },
  async autoplay(b) { // 10 spinów z bonusem i końcem księgi po drodze, zgodność kasy co do kredytu
    const t = await open(b, { seen: true, chapter: 4, berries: 497, chSpins: 1, chStake: 50 }), { p, num } = t;
    await p.evaluate(() => { let n = 0; window.sum = 0; const play = Engine.play, free = Engine.freeSpins;
      Engine.play = bet => { n++; for (;;) { const r = play(bet); if (n === 2 ? r.moons === 3 : r.moons < 3) { sum += r.total - bet * 5; return r; } } };
      Engine.freeSpins = (...a) => { const f = free(...a); f.list = f.list.slice(0, 3).map(x => ({ ...x, more: 0 })); f.total = f.list.reduce((s, x) => s + x.total, 0); sum += f.total; return f; }; });
    await p.click('#auto'); await p.click('#autoOpts [data-n="10"]');
    await p.waitForFunction(() => document.getElementById('auto').textContent === 'Autoplay', null, { timeout: 85000 });
    const s = await t.saved(), chests = s.credit - 100000 - await p.evaluate(() => sum);
    assert.equal(s.pending, 0); assert.equal(s.chapter, 0); assert.equal(s.book, 2); assert(chests > 0 && chests % 5 === 0, 'skrzynie ' + chests);
    return t;
  },
  async autoplayStop(b) {
    const t = await open(b), { p, num } = t;
    await t.rig(LOSE); await p.click('#auto'); await p.click('#autoOpts [data-n="0"]');
    await p.waitForFunction(() => document.getElementById('start').textContent === 'Stop'); await p.click('#auto'); await t.start('Start'); await p.waitForTimeout(700);
    assert.equal(await num('#credit'), 99950);
    return t;
  },
  async staryZapis(b) { // saldo z poprzedniej wersji zostaje, historia zaczyna się od wstępu
    const t = await open(b, { credit: 4321, bet: 2, muted: true }, { key: 'babciny-kompot-v1' });
    await t.stage('Skraj lasu'); assert.equal(await t.num('#credit'), 4321); await t.p.click('#stGo'); await t.start('Start');
    return t;
  },
  async testMatematyki(b) {
    const t = await open(b), { p } = t;
    await p.click('#test'); await p.click('#runTest'); await p.waitForSelector('#testOut dd', { timeout: 80000 });
    console.log((await p.innerText('#testOut')).replace(/\n+/g, ' | ')); await t.shot('test');
    return t;
  },
  async rozmiary(b) { // nic nie wystaje i liczby się mieszczą
    for (const [width, height] of [[1280, 720], [1440, 900], [920, 800], [720, 900], [360, 740]]) {
      const t = await open(b, { seen: true, credit: 1234567, bet: 9, chapter: 4, book: 2, berries: 480 }, { viewport: { width, height } });
      const r = await t.p.evaluate(() => [document.documentElement.scrollWidth, Math.round(document.getElementById('start').getBoundingClientRect().bottom), [...document.querySelectorAll('.meter output,.meter small,#map,#qText,.actions button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.textContent)]);
      assert(r[0] <= width && !r[2].length, `${width}x${height}: ${r}`); if (width > 900 || height < 800) assert(r[1] <= height, `Start poza ekranem ${width}x${height}: ${r[1]}`);
      await t.shot('ekran' + width); assert.deepEqual(t.errs, []); await t.p.context().close();
    }
  }
};
(async () => {
  const b = await chromium.launch(), only = process.argv[3];
  const res = await Promise.all(Object.entries(cases).filter(([n]) => !only || only.split(',').includes(n)).map(async ([n, f]) => {
    try { const t = await f(b); if (t) assert.deepEqual(t.errs, []); return console.log('ok', n), true; } catch (e) { console.error('BŁĄD', n, e.stack.slice(0, 900)); return false; }
  }));
  await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
})();
