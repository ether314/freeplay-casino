// Treasure Dig playtest (games lane, 2026-12-16), about a minute: plays 9 rounds on each of Treasure Dig and its Boost (every square once: corners, edges and the center), at 390 px, and checks after each dig that the
// distance shown (hit, near or far) and the wallet change match the math, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/treasuredig.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'headsrow-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.tdg-board'); return { treasure: Number(b.dataset.treasure), dug: b.dataset.dug, distance: b.dataset.distance, cellTexts: [...document.querySelectorAll('.tdg-cell')].map((c) => c.querySelector('b').textContent).join('|') }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/treasuredig-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'treasuredig', pays: math.PAYS, pct: 96 }, { route: 'treasuredigboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.tdg-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let cell = 0; cell < 9; cell++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.tdg-board').dataset.treasure !== undefined && !document.querySelector('.tdg-cell').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        await page.locator(`.tdg-cell[data-cell="${cell}"]`).click();
        await page.waitForFunction(() => document.querySelector('.tdg-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 8000 });
        const r = await readOf(page);
        const d = math.distanceOf(cell, r.treasure);
        if (Number(r.dug) !== cell || Number(r.distance) !== d) throw new Error(`treasure ${r.treasure} dug ${cell}: shown dug ${r.dug} distance ${r.distance}, the math says ${d}`);
        const shown = r.cellTexts.split('|');
        if (shown[r.treasure] !== '\u2605') throw new Error(`the treasure square shows "${shown[r.treasure]}"`);
        for (let k = 0; k < 9; k++) if (k !== r.treasure && Number(shown[k]) !== math.distanceOf(k, r.treasure)) throw new Error(`square ${k} shows "${shown[k]}", the distance is ${math.distanceOf(k, r.treasure)}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.treasure, cell, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`treasure ${r.treasure} dug ${cell}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (cell === 4 && v.route === 'treasuredig') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 9 digs on ${v.route} (every square once), each distance and wallet change equals the math's`);
      const small = await page.$$eval('.treasuredig button, .treasuredig a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /9 equally/.test(ptx) && /Corner/.test(ptx) && /Center/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every square');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/treasuredig', { waitUntil: 'load' });
    await page.waitForSelector('.tdg-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.tdg-cell').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/treasuredig', { waitUntil: 'load' });
    await rp.waitForSelector('.tdg-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.tdg-cell').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.tdg-cell[data-cell="0"]').click();
    await rp.waitForFunction(() => document.querySelector('.tdg-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.treasure, 0) - 500, 'with reduced motion the dig resolves at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
