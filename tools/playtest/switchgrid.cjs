// Switch Grid playtest (games lane, 2026-12-08), about 60 seconds: deals 6 times on each of Switch Grid and its Boost at 390 px and checks, for each, that the dealt
// board is one of the 4,096 solvable boards, that the shown solution clears it to a fully dark grid in exactly the fewest presses, that the wallet changed by exactly
// what the game's own math pays, and that the Paytable states the return. Then: leaving mid-solution still pays the round, and Space with reduced motion at 320 px.
// Usage: node tools/playtest/switchgrid.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'switchgrid-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => ({ start: Number(document.querySelector('.sg-board').dataset.start), presses: Number(document.querySelector('.sg-board').dataset.presses), lit: document.querySelectorAll('.sg-cell.on').length }));
const done = (page) => page.waitForFunction(() => document.querySelector('.sg-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/switchgrid-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'switchgrid', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'switchgrid', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'switchgridboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'switchgridboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.sg-board');
      await page.waitForTimeout(400);
      await page.locator(`.sg-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.sg-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 6; i++) {
        await page.evaluate(() => document.querySelector('.sg-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await done(page);
        const r = await readOf(page);
        const sol = math.solve(r.start);
        if (!sol) throw new Error('board ' + r.start + ' is not solvable');
        if (sol.count !== r.presses) throw new Error(`board ${r.start}: shown solution has ${r.presses} presses, the shortest is ${sol.count}`);
        if (r.lit !== 0) throw new Error(`${r.lit} lights still on after the solution`);
        const next = await balance(page);
        const expect = Math.round(500 * v.pays[sol.count]) - 500;
        if (next - wallet !== expect) throw new Error(`board ${r.start} (${sol.count} presses): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 6 deals on ${v.route}, every board is solvable, the solution clears it in the fewest presses and each wallet change equals the math's pay`);
      const small = await page.$$eval('.switchgrid button, .switchgrid a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /4,096/.test(ptx) && /1,440 of 4,096/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the exact board counts');
      await page.keyboard.press('Escape');
    }
    // leaving mid-solution still pays the round
    await page.goto(base + '#/switchgrid', { waitUntil: 'load' });
    await page.evaluate(() => localStorage.removeItem('freeplay.switchgrid.risk.v1')); // the loop above left Wild saved
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.sg-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.sg-board').dataset.start !== undefined && document.querySelector('.sg-board').dataset.presses !== undefined, null, { timeout: 5000 });
    const mid = await readOf(page);
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const after = await balance(page);
    const exp = Math.round(500 * math.PAYS[mid.presses]) - 500;
    check(after - before === exp, `leaving mid-solution settles the round (${mid.presses} presses, wallet ${before} to ${after})`);
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/switchgrid', { waitUntil: 'load' });
    await rp.waitForSelector('.sg-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === Math.round(500 * math.PAYS[math.solve(r.start).count]) - 500 && r.lit === 0, 'Space deals, and with reduced motion the grid arrives cleared and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
