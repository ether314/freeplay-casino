// Ring Echo playtest (games lane, 2026-12-08), about 40 seconds: spins 8 times on each of Ring Echo and its Boost at 390 px and checks, for each,
// that the wallet changed by exactly what the game's own math pays for the segment that lit up, that the lit segment is the one under the pointer
// (the ring's final rotation), and that the Paytable states the return. Then Space and reduced motion at 320 px.
// Usage: node tools/playtest/ringecho.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'ringecho-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const hitOf = (page) => page.$eval('.rg-seg.hit', (e) => Number(e.dataset.i));
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/ringecho-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'ringecho', values: math.VALUES, pct: 96, risk: 'calm' }, { route: 'ringecho', values: math.WILD_VALUES, pct: 96, risk: 'wild' }, { route: 'ringechoboost', values: math.BOOST_VALUES, pct: 102, risk: 'calm' }, { route: 'ringechoboost', values: math.BOOST_WILD_VALUES, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.rg-ring');
      await page.waitForTimeout(400);
      await page.locator(`.rg-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.rg-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' ring selected');
      const shown = await page.$$eval('.rg-seg span', (els) => els.map((e) => e.textContent));
      check(shown.every((t, k) => t === (v.values[k] ? '×' + v.values[k].toLocaleString('en-US', { minimumFractionDigits: v.values[k] % 1 ? 2 : 0, maximumFractionDigits: 2 }) : '·')), v.route + ' (' + v.risk + '): the ring shows the table\'s values');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.getByRole('button', { name: 'Spin', exact: true }).click();
        await page.waitForSelector('.rg-seg.hit', { timeout: 9000 });
        await page.waitForFunction(() => !document.querySelector('.btn-primary.big').disabled, null, { timeout: 5000 });
        const seg = await hitOf(page);
        // the ring's rotation puts that segment under the pointer: -(seg*30) modulo 360
        const rot = await page.$eval('.rg-ring', (e) => { const m = e.style.transform.match(/rotate\((-?[\d.]+)deg\)/); return m ? Number(m[1]) : NaN; });
        const under = ((((-rot) % 360) + 360) % 360) / 30;
        if (Math.abs(under - seg) > 1e-6 && Math.abs(under - seg - 12) > 1e-6) throw new Error(`segment ${seg} lit but the ring has ${under} under the pointer`);
        const next = await balance(page);
        const expect = math.returnFor(500, seg, v.values) - 500;
        if (next - wallet !== expect) throw new Error(`segment ${seg}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        await page.evaluate(() => document.querySelectorAll('.rg-seg').forEach((s) => s.classList.remove('hit', 'near')));
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 spins on ${v.route}, each lit segment is under the pointer and each wallet change equals the math's pay`);
      const small = await page.$$eval('.ringecho button, .ringecho a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /12 segments/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the ring');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/ringecho', { waitUntil: 'load' });
    await rp.waitForSelector('.rg-ring');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForSelector('.rg-seg.hit', { timeout: 4000 });
    const seg = await hitOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, seg) - 500, 'Space spins, and with reduced motion the result lights up at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
