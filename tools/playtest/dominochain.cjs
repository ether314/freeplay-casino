// Domino Chain playtest (games lane, 2026-12-08), about 25 seconds: deals 10 hands on each of Domino Chain and its Boost at 390 px and checks, for
// each, that the wallet changed by exactly what the game's own math pays for the three dominoes on screen (read from their labels), and that
// the Paytable states the return. Then Space and reduced motion on a 320 px window. Usage: node tools/playtest/dominochain.cjs [screenshotDir]
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'dominochain-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const tilesOf = (page) => page.$$eval('.dm-tile:not(.ghost)', (els) => els.map((e) => (e.getAttribute('aria-label').match(/(\d) and (\d)/) || []).slice(1, 3).map(Number)));
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/dominochain-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'dominochain', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'dominochain', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'dominochainboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'dominochainboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.dm-row');
      await page.waitForTimeout(400);
      await page.locator(`.dm-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.dm-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 10; i++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelectorAll('.dm-tile:not(.ghost)').length === 3 && document.querySelector('.dm-row.done'), null, { timeout: 8000 });
        await page.waitForFunction(() => !document.querySelector('.btn-primary.big').disabled, null, { timeout: 5000 });
        const hand = await tilesOf(page);
        const next = await balance(page);
        const expect = math.returnFor(500, hand, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`hand ${JSON.stringify(hand)}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        await page.evaluate(() => document.querySelector('.dm-row').classList.remove('done'));
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 10 deals on ${v.route}, each wallet change equals the math's pay for the dominoes on screen`);
      const small = await page.$$eval('.dominochain button, .dominochain a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /Ring/.test(ptx) && /3,276/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the hands');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/dominochain', { waitUntil: 'load' });
    await rp.waitForSelector('.dm-row');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => document.querySelectorAll('.dm-tile:not(.ghost)').length === 3 && document.querySelector('.dm-row.done'), null, { timeout: 4000 });
    const hand = await tilesOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, hand) - 500, 'Space deals, and with reduced motion the dominoes arrive at once and pay the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
