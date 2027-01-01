// Plays Deuces Wild Boost in a real browser: what is paid matches js/games/deuceswild-math.js, the coach stops a hold that breaks basic strategy and
// stays quiet on a basic one, its count adds up, and leaving before the draw still settles the round.
// Usage: node tools/playtest/deuceswild.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'deuceswild-'));

const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); };
  const pass = (m) => console.log('ok: ' + m);
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/deuceswild-math.js')).href);
    const cardOf = ([r, s]) => ['♠', '♥', '♦', '♣'].indexOf(s) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(r);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    const hand = async () => (await page.$$eval('.dw-card .hl-card', (els) => els.map((e) => [e.querySelector('.hl-r')?.textContent || '', e.querySelector('.hl-s')?.textContent || '']))).map(cardOf);
    const go = (text) => page.waitForFunction((t) => { const b = document.querySelector('.dw-go'); return b && b.textContent === t && !b.disabled; }, text, { timeout: 10000 });
    const holdMask = async (mask) => { for (let i = 0; i < 5; i++) if ((mask >> i) & 1) await page.locator('.dw-card').nth(i).click(); };
    const open = async () => {
      await page.goto(base + 'index.html', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 1000000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); localStorage.removeItem('freeplay.deuceswild.coach'); });
      await page.goto(base + 'index.html#/deuceswildboost', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await go('Deal');
    };
    await open();

    let mistakes = 0, paid = 0;
    const HANDS = 30;
    for (let n = 0; n < HANDS; n++) {
      const before = await wallet(page);
      await page.click('.dw-btn:text("Bet max")');
      await go('Draw');
      const cards = await hand();
      const basic = math.basicStrategy(cards);
      const ev = math.analyze(cards);
      const bad = n % 2 === 1;
      const mask = bad ? [31, 0, 1, 3, 30].find((m) => math.judge(cards, m, ev).verdict === 'mistake') : basic.masks[0];
      await holdMask(mask);
      if (n === 0) { await page.click('.dw-btn:text("Hint")'); await page.screenshot({ path: path.join(outDir, 'hold-390.png'), fullPage: true }); }
      await page.click('.dw-go');
      if (bad) {
        await go('Draw anyway');
        check(await page.locator('.dw-advice.bad').count() === 1, 'no warning on a mistake');
        if (!mistakes) await page.screenshot({ path: path.join(outDir, 'warning-390.png'), fullPage: true });
        mistakes++;
        await page.click('.dw-go');
      }
      await go('Deal');
      const final = await hand();
      for (let i = 0; i < 5; i++) if ((mask >> i) & 1) check(final[i] === cards[i], 'a held card changed');
      const ret = math.returnFor(100, 5, math.classify(final));
      const after = await wallet(page);
      check(after.balance === before.balance - 500 + ret, `hand ${n}: ${math.classify(final)} should pay ${ret}; wallet moved ${after.balance - before.balance + 500}`);
      check(after.rounds === before.rounds + 1, 'the round was not counted');
      if (!bad) check(await page.locator('.dw-advice.bad').count() === 0, 'a basic play was called a mistake');
      paid += ret;
    }
    pass(`${HANDS} hands paid as the table says (${paid / 100} returned); held cards stayed`);
    pass(`${mistakes} wrong holds were each stopped before the draw; basic holds were not`);
    const tally = await page.textContent('.dw-tally');
    check(tally.startsWith(`${HANDS} hands · ${mistakes} mistakes`), 'tally reads: ' + tally);
    pass('the coach count: ' + tally);

    // one coin: a natural royal column of 250, and the bet is one coin
    await page.click('.dw-btn:text("Bet one")');
    const b0 = await wallet(page);
    await page.click('.dw-go');
    await go('Draw');
    check((await wallet(page)).balance === b0.balance - 100, 'one coin should cost ₿1');
    pass('Bet one cycles from five coins to one');

    // leave before the draw: the dealt hand is kept and paid once
    const dealt = await hand();
    const owed = math.returnFor(100, 1, math.classify(dealt));
    await page.goto(base + 'index.html#/', { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const left = await wallet(page);
    check(left.balance === b0.balance - 100 + owed && left.rounds === b0.rounds + 1, `leaving paid ${left.balance - b0.balance + 100}, expected ${owed}`);
    pass('leaving before Draw settles the dealt hand once');

    for (const [w, h] of [[320, 700], [390, 844], [1280, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await open();
      await page.click('.dw-go');
      await go('Draw');
      await page.click('.dw-lesson summary');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(wide <= 0, `sideways scroll of ${wide}px at ${w}`);
      const cut = await page.$$eval('.dw-pays th, .dw-pays td', (els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      check(!cut.length, `pay table text cut at ${w}: ${cut.join(', ')}`);
      await page.screenshot({ path: path.join(outDir, `screen-${w}.png`), fullPage: w !== 1280 });
    }
    pass('no sideways scroll and no cut pay table text at 320, 390 and 1280');
    check(!errors.length, 'page errors: ' + errors.join(' | '));
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? ' | ' + errors.join(' | ') : ''));
  }
  await browser.close();
  server.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
});
