// Yacht playtest (games lane, 2026-12-23), about a minute: plays turns on Yacht and its Boost at 390 px, holding by the solver's marks or at random, and
// checks that held dice never change, the turn ends after two re-rolls or on Stand, and the wallet change equals the math's pay. Leaving mid-turn, to
// the lobby or by reload, must pay the dice as they lie (this is Yacht's leave proof; leave-check.cjs reports it as OWN). Also: the best-hold marks,
// number keys, 44 px taps, reduced motion and 320 px.
// Usage: node tools/playtest/yacht.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'yacht-'));
const wallet = (page) => page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); return { balance: r.balance ?? 10000, rounds: r.stats?.rounds || 0 }; });
const read = (page) => page.evaluate(() => ({
  dice: [...document.querySelectorAll('.yht-die')].map((b) => Number(b.dataset.face)),
  held: [...document.querySelectorAll('.yht-die')].map((b) => b.classList.contains('held')),
  best: [...document.querySelectorAll('.yht-die')].map((b) => b.classList.contains('best')),
  rolling: !!document.querySelector('.yht-die.rolling'),
  done: document.querySelector('.yht-stage').classList.contains('done'),
  button: document.querySelector('.yht-go').textContent,
}));
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/yacht-math.js')).href);
    const watch = (p) => { p.on('pageerror', (e) => errors.push(String(e.message))); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };
    const fund = async (p) => {
      await p.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 100000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
    };
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    watch(page);
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'yacht', pays: math.PAYS }, { route: 'yachtboost', pays: math.BOOST_PAYS }]) {
      await fund(page);
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.yht-go');
      const shown = await page.$$eval('.yht-pay', (els) => els.map((e) => [e.dataset.hand, e.querySelector('b').textContent]));
      check(shown.length === math.HANDS.length && shown.every(([id, t]) => t === v.pays[id].toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×'), v.route + ': the pay row shows the math pays');
      const solved = math.solve(v.pays);
      let w = (await wallet(page)).balance;
      let paid = 0, stood = 0;
      for (let i = 0; i < 14; i++) {
        await page.locator('.yht-go').click();
        let s = await read(page);
        let rolls = 1;
        const marked = i % 2 === 0;
        if ((await page.locator('.yht-hint input').isChecked()) !== marked) await page.locator('.yht-hint').click();
        while (!s.done) {
          s = await read(page);
          const want = math.bestHold(solved, s.dice, 3 - rolls);
          if (marked && s.best.join() !== want.join()) throw new Error(`marks ${s.best} for ${s.dice}, the solver holds ${want}`);
          const holds = marked ? want : s.dice.map((_, k) => (i + k + rolls) % 3 === 0);
          for (let k = 0; k < 5; k++) if (holds[k] !== s.held[k]) await page.locator('.yht-die').nth(k).click();
          if (i === 2 && rolls === 1 && v.route === 'yacht') await page.screenshot({ path: path.join(outDir, 'holding-390.png') });
          const before = await read(page);
          if (holds.every(Boolean)) { if (before.button !== 'Stand') throw new Error('all held but the button says ' + before.button); stood++; }
          await page.locator('.yht-go').click();
          const after = await read(page);
          if (holds.some((hold, k) => hold && after.dice[k] !== before.dice[k])) throw new Error(`a held die changed: ${before.dice} to ${after.dice}`);
          rolls++;
          s = after;
          if (rolls > 3) throw new Error('a fourth roll was allowed');
        }
        const expect = math.returnFor(500, s.dice, v.pays) - 500;
        const now = (await wallet(page)).balance;
        if (now - w !== expect) throw new Error(`${s.dice}: wallet moved ${now - w}, the math says ${expect}`);
        if (expect > -500) paid++;
        w = now;
      }
      console.log(`ok: 14 turns on ${v.route} (${paid} paid something, ${stood} stood), marks match the solver, held dice never change, wallet changes equal the math's`);
      const small = await page.$$eval('.yacht button, .yacht a.back, .yht-hint', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((e) => e.h < 44 || e.w < 44));
      check(small.length === 0, v.route + ': every control is at least 44 px' + (small.length ? ' ' + JSON.stringify(small) : ''));
    }
    // the number keys hold dice
    await page.goto(base + '#/yacht', { waitUntil: 'load' });
    await page.waitForSelector('.yht-go');
    await page.keyboard.press('Space');
    await page.keyboard.press('2');
    check((await read(page)).held.join() === 'false,true,false,false,false', 'Space rolls and the 2 key holds the second die');
    // leaving mid-turn pays the dice as they lie
    for (let i = 0; i < 6; i++) {
      const how = i % 2 ? 'reload' : 'lobby';
      await fund(page);
      await page.goto(base + '#/yacht', { waitUntil: 'load' });
      await page.waitForSelector('.yht-go');
      const before = await wallet(page);
      await page.locator('.yht-go').click();
      if (i > 2) await page.locator('.yht-go').click();
      const lie = (await read(page)).dice;
      if (how === 'lobby') { await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('a.tile'); } else { await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.yht-go'); }
      const after = await wallet(page);
      const want = math.returnFor(500, lie) - 500;
      if (after.balance - before.balance !== want || after.rounds !== before.rounds + 1) throw new Error(`leaving (${how}) with ${lie}: wallet ${after.balance - before.balance} (want ${want}), rounds +${after.rounds - before.rounds}`);
    }
    console.log('ok: leaving mid-turn six times (lobby and reload, after one and two rolls) paid the dice as they lay');
    await ctx.close();
    const sc = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const sp = await sc.newPage();
    watch(sp);
    await sp.goto(base + '#/yacht', { waitUntil: 'load' });
    await sp.waitForSelector('.yht-go');
    await sp.locator('.yht-go').click();
    await sp.waitForFunction(() => !document.querySelector('.yht-go').disabled, null, { timeout: 8000 });
    await sp.locator('.yht-die').nth(0).click();
    check(await sp.evaluate(() => document.documentElement.scrollWidth <= 320), 'no sideways scroll at 320 px with the dice animating');
    await sp.screenshot({ path: path.join(outDir, 'yacht-320.png') });
    await sc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
