// Shut the Box playtest (games lane, 2026-12-23), about a minute: plays games on Shut the Box and its Boost at 390 px by clicking the offered groups, and
// checks each roll's groups, the tiles closed, the dice used, the end only when nothing fits, and the wallet change against the math. Leaving mid-game:
// with every die forced to 5, the game must be finished by the largest-tile rule and paid exactly, before and after a choice, to the lobby and on reload.
// This is Shut the Box's leave proof (leave-check.cjs reports it as OWN). Also: the best-move mark, 44 px taps, reduced motion and 320 px.
// Usage: node tools/playtest/shutbox.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'shutbox-'));
const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
const board = (page) => page.evaluate(() => ({
  open: [...document.querySelectorAll('.sbx-tile:not(.shut)')].reduce((m, e) => m | (1 << (Number(e.dataset.tile) - 1)), 0),
  dice: [...document.querySelectorAll('.sbx-die:not(.rolling)')].map((d) => Number(d.getAttribute('aria-label').replace(/\D/g, ''))),
  picks: [...document.querySelectorAll('.sbx-pick')].map((b) => Number(b.dataset.mask)),
  best: Number(document.querySelector('.sbx-pick.best')?.dataset.mask || 0),
  done: document.querySelector('.sbx-stage').classList.contains('done'),
}));
/** Every die comes up 5: randInt(6) is the 32-bit draw modulo 6. */
const FIVES = () => { Crypto.prototype.getRandomValues = function (a) { a.fill(4); return a; }; };
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/shutbox-math.js')).href);
    const watch = (p) => { p.on('pageerror', (e) => errors.push(String(e.message))); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };
    const fund = async (p) => {
      await p.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 100000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
    };
    const settled = (p) => p.waitForFunction(() => document.querySelector('.sbx-stage.done') || document.querySelector('.sbx-pick'), null, { timeout: 8000 });
    const play = async (p, choose) => {
      await p.getByRole('button', { name: 'Play', exact: true }).click();
      await p.waitForFunction(() => !document.querySelector('.sbx-stage').classList.contains('done'));
      let turns = 0;
      for (;;) {
        await settled(p);
        const s = await board(p);
        if (s.done) return { ...s, turns };
        const sum = s.dice.reduce((a, c) => a + c, 0);
        if (s.dice.length !== math.diceFor(s.open)) throw new Error(`${s.dice.length} dice with ${math.sumOf(s.open)} open`);
        const want = math.options(s.open, sum);
        if (s.picks.length !== want.length || want.some((m) => !s.picks.includes(m))) throw new Error(`roll ${sum} on ${math.tilesOf(s.open)}: offered ${s.picks}, want ${want}`);
        const pick = choose(s, sum);
        await p.locator(`.sbx-pick[data-mask="${pick}"]`).click();
        const after = await board(p);
        if (after.open !== (s.open & ~pick)) throw new Error(`closing ${pick} left ${after.open}`);
        turns++;
      }
    };
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    watch(page);
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'shutbox', pays: math.PAYS }, { route: 'shutboxboost', pays: math.BOOST_PAYS }]) {
      await fund(page);
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.sbx-go');
      const shown = await page.$$eval('.sbx-pay b', (els) => els.map((e) => e.textContent));
      check(JSON.stringify(shown) === JSON.stringify(v.pays.map((r) => r.pay.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×')), v.route + ': the pay row shows the math pays');
      let w = (await wallet(page)).balance;
      const values = math.solve(v.pays);
      let paid = 0;
      for (let i = 0; i < 12; i++) {
        if (i === 6) { await page.getByRole('button', { name: 'Play', exact: true }).click(); await settled(page); const s = await board(page); if (!s.done) { await page.locator('.sbx-hint').click(); const marked = await board(page); const sum = marked.dice.reduce((a, c) => a + c, 0); if (marked.best !== math.best(values, marked.open, sum, v.pays).pick) throw new Error('the marked move is not the solver\'s'); if (i === 6 && v.route === 'shutbox') await page.screenshot({ path: path.join(outDir, 'playing-390.png') }); const small = await page.$$eval('.sbx-pick, .sbx-hint', (els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length); if (small) throw new Error('a choice is under 44 px'); await page.locator('.sbx-hint').click(); } await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('a.tile'); await page.goto(base + '#/' + v.route); await page.waitForSelector('.sbx-go'); w = (await wallet(page)).balance; }
        const s = await play(page, i % 2 ? (st) => st.picks[0] : (st, sum) => math.best(values, st.open, sum, v.pays).pick);
        const sum = s.dice.reduce((a, c) => a + c, 0);
        if (s.open && math.options(s.open, sum).length) throw new Error(`ended with ${math.tilesOf(s.open)} open although ${sum} fits`);
        const expect = math.returnFor(500, math.sumOf(s.open), v.pays) - 500;
        const now = (await wallet(page)).balance;
        if (now - w !== expect) throw new Error(`${math.sumOf(s.open)} left: wallet moved ${now - w}, the math says ${expect}`);
        if (expect > -500) paid++;
        w = now;
      }
      console.log(`ok: 12 games on ${v.route} (${paid} paid something), every roll offers exactly the groups that fit, and wallet changes equal the math's`);
      const small = await page.$$eval('.shutbox button, .shutbox a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, v.route + ': every control is at least 44 px' + (small.length ? ' ' + JSON.stringify(small) : ''));
    }
    await ctx.close();
    // leaving mid-game: with every die a 5 the plain rule is known to the end
    const finish = (open) => { let m = open; while (m) { const pick = math.plainPick(m, 5 * math.diceFor(m)); if (!pick) break; m &= ~pick; } return m; };
    const rc = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    watch(rp);
    await rp.addInitScript(FIVES);
    for (const how of ['lobby', 'reload']) for (const choice of [null, 'last']) {
      await fund(rp);
      await rp.goto(base + '#/shutbox', { waitUntil: 'load' });
      await rp.waitForSelector('.sbx-go');
      const before = await wallet(rp);
      await rp.getByRole('button', { name: 'Play', exact: true }).click();
      await rp.waitForSelector('.sbx-pick');
      let open = math.ALL;
      if (choice) {
        const s = await board(rp);
        const pick = s.picks[s.picks.length - 1];
        await rp.locator(`.sbx-pick[data-mask="${pick}"]`).click();
        await rp.waitForTimeout(100);
        open &= ~pick;
      }
      if (how === 'lobby') { await rp.evaluate(() => { location.hash = '#/'; }); await rp.waitForSelector('a.tile'); } else { await rp.reload({ waitUntil: 'load' }); await rp.waitForSelector('.sbx-go'); }
      const after = await wallet(rp);
      const want = math.returnFor(500, math.sumOf(finish(open))) - 500;
      if (after.balance - before.balance !== want || after.rounds !== before.rounds + 1) throw new Error(`leaving to ${how} ${choice ? 'after a choice' : 'before choosing'}: wallet ${after.balance - before.balance} (want ${want}), rounds +${after.rounds - before.rounds}`);
      console.log(`ok: leaving (${how}, ${choice ? 'after a choice' : 'before choosing'}) finishes by the largest-tile rule and pays ${want}`);
    }
    await rc.close();
    const sc = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const sp = await sc.newPage();
    watch(sp);
    await sp.goto(base + '#/shutbox', { waitUntil: 'load' });
    await sp.waitForSelector('.sbx-go');
    await sp.keyboard.press('Space');
    await settled(sp);
    await sp.waitForTimeout(300);
    check(await sp.evaluate(() => document.documentElement.scrollWidth <= 320), 'Space starts a game; no sideways scroll at 320 px with the dice animating');
    await sp.screenshot({ path: path.join(outDir, 'shutbox-320.png') });
    await sc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
