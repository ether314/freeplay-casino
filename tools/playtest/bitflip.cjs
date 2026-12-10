// Bit Flip Lights playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Bit Flip Lights and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the four presses shown are the recorded presses, that the lights drawn and the count are the math's replay of them, that the counter and the wallet change equal the math's (the game's own math pays), and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/bitflip.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'bitflip-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.bf-board');
  return { presses: b.dataset.presses, lit: Number(b.dataset.lit), mask: Number(b.dataset.mask), pills: [...document.querySelectorAll('.bf-pill')].map((e) => e.dataset.cell || ''), drawn: [...document.querySelectorAll('.bf-cell')].reduce((m, e, i) => m | (e.dataset.on === '1' ? 1 << i : 0), 0), counter: document.querySelector('.bf-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.bf-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/bitflip-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'bitflip', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'bitflip', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'bitflipboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'bitflipboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.bf-board');
      await page.waitForTimeout(400);
      await page.locator(`.bf-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.bf-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.bf-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.bf-board.done') && document.querySelector('.bf-board').dataset.lit !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        const mv = [...r.presses].map(Number);
        if (mv.length !== 4 || mv.some((k) => !(k >= 0 && k <= 8))) throw new Error('bad presses ' + r.presses);
        if (r.pills.join('') !== r.presses) throw new Error(`pills ${r.pills.join('')} differ from the recorded presses ${r.presses}`);
        const m = math.run(mv);
        if (r.mask !== m.mask || r.lit !== m.lit) throw new Error(`presses ${r.presses}: mask ${r.mask} lit ${r.lit}, the math says ${m.mask} lit ${m.lit}`);
        if (r.drawn !== m.mask) throw new Error(`the lights drawn are ${r.drawn}, the math says ${m.mask}`);
        if (r.counter !== `Lights on: ${m.lit}`) throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, mv, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`presses ${r.presses} (lit ${r.lit}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every replay is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.bitflip button, .bitflip a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /6,561/.test(ptx) && /1,920 of 6,561/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/bitflip', { waitUntil: 'load' });
    await rp.waitForSelector('.bf-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, [...r.presses].map(Number)) - 500, 'Space deals, and with reduced motion the presses arrive at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
