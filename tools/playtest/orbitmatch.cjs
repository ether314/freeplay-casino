// Orbit Match playtest (games lane, 2026-12-08), about 50 seconds: deals 6 times on each of Orbit Match and its Boost at 390 px and checks, for each,
// that the wallet changed by exactly what the game's own math pays for the two rings on screen (read from the slots), that the lit slots are the best
// alignment's matches (their count is the score), and that the Paytable states the return. Then Space and reduced motion at 320 px.
// Usage: node tools/playtest/orbitmatch.cjs [screenshotDir]      (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'orbitmatch-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const ringsOf = (page) => page.evaluate(() => ({ outer: [...document.querySelectorAll('.ob-slot.outer')].map((e) => Number(e.dataset.s)), inner: [...document.querySelectorAll('.ob-slot.inner')].map((e) => Number(e.dataset.s)), litOuter: document.querySelectorAll('.ob-slot.outer.hit').length, litInner: document.querySelectorAll('.ob-slot.inner.hit').length }));
const done = (page) => page.waitForFunction(() => document.querySelector('.ob-stage.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(ROOT, 'js/games/orbitmatch-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'orbitmatch', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'orbitmatch', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'orbitmatchboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'orbitmatchboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.ob-stage');
      await page.waitForTimeout(400);
      // before the first deal every one of the twelve slots shows a rendered symbol, and each image decodes
      const idle = await page.$$eval('.ob-slot', (slots) => slots.map((s) => ({ sym: /\bs[0-3]\b/.test(s.className), url: getComputedStyle(s.querySelector('.ob-sym')).backgroundImage })));
      check(idle.length === 12 && idle.every((x) => x.sym && /url\(/.test(x.url)), v.route + ': all 12 slots show a symbol before the first deal');
      const decoded = await page.evaluate(async () => {
        const urls = [...new Set([...document.querySelectorAll('.ob-slot .ob-sym')].map((e) => getComputedStyle(e).backgroundImage.replace(/^url\("?|"?\)$/g, '')))];
        const ok = await Promise.all(urls.map((u) => { const im = new Image(); im.src = u; return im.decode().then(() => true, () => false); }));
        return { n: urls.length, ok: ok.every(Boolean) };
      });
      check(decoded.n === 4 && decoded.ok, v.route + ': the four symbol images load (' + decoded.n + ' distinct, all decode: ' + decoded.ok + ')');
      await page.locator(`.ob-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.ob-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 6; i++) {
        await page.evaluate(() => document.querySelector('.ob-stage').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await done(page);
        const r = await ringsOf(page);
        const top = math.best(r.outer, r.inner);
        if (r.litOuter !== top.score || r.litInner !== top.score) throw new Error(`rings ${r.outer} / ${r.inner}: ${r.litOuter} outer and ${r.litInner} inner slots lit, the best alignment has ${top.score} matches`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.outer, r.inner, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`rings ${r.outer} / ${r.inner}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 6 deals on ${v.route}, the lit slots are the best alignment and each wallet change equals the math's pay`);
      const small = await page.$$eval('.orbitmatch button, .orbitmatch a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /16,777,216/.test(ptx) && /1 pair in 690/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/orbitmatch', { waitUntil: 'load' });
    await rp.waitForSelector('.ob-stage');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await ringsOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.outer, r.inner) - 500, 'Space deals, and with reduced motion the rings arrive aligned and pay the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
