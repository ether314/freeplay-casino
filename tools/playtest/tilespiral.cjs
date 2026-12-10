// Tile Spiral playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Tile Spiral and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the board drawn is a shuffle of 1 to 9, that the spiral reading, the ascent marks and the count are the math's, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/tilespiral.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'tilespiral-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.spl-board');
  return { board: b.dataset.board, spiral: b.dataset.spiral, ascents: Number(b.dataset.ascents), cells: [...document.querySelectorAll('.spl-cell')].map((e) => e.dataset.v || '').join(''), nums: [...document.querySelectorAll('.spl-num')].map((e) => e.textContent).join(''), steps: [...document.querySelectorAll('.spl-step')].map((e) => e.dataset.step), counter: document.querySelector('.spl-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.spl-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/tilespiral-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'tilespiral', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'tilespiral', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'tilespiralboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'tilespiralboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.spl-board');
      await page.waitForTimeout(400);
      await page.locator(`.spl-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.spl-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.spl-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.spl-board.done') && document.querySelector('.spl-board').dataset.ascents !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (r.cells !== r.board) throw new Error(`cells ${r.cells} differ from the recorded board ${r.board}`);
        const tiles = [...r.board].map(Number);
        if ([...tiles].sort().join('') !== '123456789') throw new Error('not a shuffle of 1 to 9: ' + r.board);
        const order = math.spiralOf(tiles);
        if (r.spiral !== order.join('') || r.nums !== r.spiral) throw new Error(`spiral ${r.spiral} / shown ${r.nums}, the math says ${order.join('')}`);
        const up = math.ascentsAt(order);
        const marks = order.slice(1).map((_, i) => (up.includes(i) ? 'up' : 'down'));
        if (r.steps.join() !== marks.join() || r.ascents !== up.length) throw new Error(`steps ${r.steps} (${r.ascents}), the math says ${marks} (${up.length})`);
        if (r.counter !== `Ascents: ${up.length}`) throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, tiles, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`board ${r.board} (ascents ${r.ascents}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every lit run is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.tilespiral button, .tilespiral a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /362,880/.test(ptx) && /156,190 of 362,880/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/tilespiral', { waitUntil: 'load' });
    await rp.waitForSelector('.spl-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, [...r.board].map(Number)) - 500, 'Space deals, and with reduced motion the board arrives at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
