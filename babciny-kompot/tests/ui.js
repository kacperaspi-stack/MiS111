// node tests/ui.js  (wymaga Playwright): gra w przeglądarce od spinu po zapis
const assert = require('assert'), path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const url = 'file://' + path.join(__dirname, '../index.html'), reload = async () => { await p.goto(url); await p.waitForSelector('#side li'); };
  const num = async id => +(await p.textContent(id)).replace(/\s/g, '');
  const start = t => p.waitForFunction(t => document.getElementById('start').textContent === t && !document.getElementById('start').disabled, t);
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('babciny-kompot-v1')));
  // Wymuszony wynik: pierwszy układ spełniający warunek (np. wygrana lub pusto)
  const rig = win => p.evaluate(win => { const real = Engine.__spin = Engine.__spin || Engine.spin;
    Engine.spin = () => { for (;;) { const s = real(); if (!!Engine.evaluate(Engine.grid(s), 1).total === win) return s; } }; }, win);
  await reload();
  assert.equal(await num('#credit'), 100000);

  // przegrany spin, spacja kręci i przyspiesza
  await rig(false); await p.keyboard.press('Space'); await p.keyboard.press('Space'); await start('Start');
  assert.equal(await num('#credit'), 99950);

  // wygrana i odbiór
  await rig(true); await p.click('#start'); await p.click('#start'); await start('Odbierz');
  let s = await saved(); assert(s.pending > 0); assert.equal(s.credit, 99900);
  await p.keyboard.press('Space'); assert.equal(await num('#credit'), 99900 + s.pending);

  // wygrana nieodebrana przed odświeżeniem wraca na saldo
  await p.click('#start'); s = await saved(); await reload();
  assert.equal(await num('#credit'), s.credit + s.pending);

  // ryzyko: pięć trafień z rzędu, potem pudło
  await rig(true); await p.click('#start'); await p.click('#start'); await start('Odbierz');
  s = await saved(); await p.evaluate(() => { Engine.randomInt = () => 0; });
  await p.click('#risk');
  for (let i = 0; i < 5; i++) await p.click('#red');
  await start('Start');
  assert.equal(await num('#credit'), s.credit + s.pending * 32);
  await p.click('#start'); await p.click('#start'); await start('Odbierz');
  s = await saved(); await p.click('#risk'); await p.click('#black'); await start('Start');
  assert.equal(await num('#credit'), s.credit); assert.equal(await num('#won'), 0);
  assert.equal((await saved()).cards.length, 6);

  // stawka skaluje tabelę
  await p.click('#betUp'); assert.equal(await num('#bet'), 100);
  await p.click('#paytable'); assert((await p.textContent('#payGrid')).replace(/\s/g, '').includes('120000')); await p.click('#payDlg .close');

  // autoplay 10 spinów, zawsze pusto: saldo spada dokładnie o 10 stawek
  await reload(); await rig(false); const c = await num('#credit');
  await p.click('#auto'); await p.click('#autoOpts [data-n="10"]');
  for (let i = 0; i < 200 && (await p.textContent('#auto')) !== 'Autoplay'; i++) { if (await p.textContent('#start') === 'Stop') await p.click('#start'); await p.waitForTimeout(100); }
  assert.equal(await num('#credit'), c - 1000);
  // zatrzymanie w trakcie spinu
  await p.click('#auto'); await p.click('#autoOpts [data-n="0"]'); await p.waitForFunction(() => document.getElementById('start').textContent === 'Stop');
  await p.click('#auto'); await start('Start'); await p.waitForTimeout(600);
  assert.equal(await num('#credit'), c - 1100);

  // brak kredytów, wyciszenie, reset
  await p.evaluate(() => { const k = 'babciny-kompot-v1', d = JSON.parse(localStorage.getItem(k)); d.credit = 7; localStorage.setItem(k, JSON.stringify(d)); });
  await reload(); await p.click('#start'); assert.match(await p.textContent('#msg'), /Za mało/);
  await p.click('#mute'); await reload(); assert.equal(await p.getAttribute('#mute', 'aria-pressed'), 'true');
  await p.click('#reset'); await p.click('#resetYes'); assert.equal(await num('#credit'), 100000);

  // test matematyki w przeglądarce
  await p.click('#test'); await p.click('#runTest'); await p.waitForSelector('#testOut dd', { timeout: 60000 });
  console.log((await p.innerText('#testOut')).replace(/\n+/g, ' | '));
  assert.deepEqual(errs, []);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
