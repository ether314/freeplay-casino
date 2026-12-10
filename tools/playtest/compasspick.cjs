// Compass Pick playtest (games lane, 2026-12-08), about 50 seconds: spins 8 times on each of Compass Pick and its Boost at 390 px, choosing a
// different direction each time, and checks that the wallet changed by exactly what the game's own math pays for the pick and the landing, that the
// needle's final rotation points at the landing, and that the Paytable states the return. Also Space and reduced motion at 320 px, and that the
// pick is remembered. Usage: node tools/playtest/compasspick.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'compasspick-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const result = (page) => page.evaluate(() => { const c = document.querySelector('.cp2-compass'); const m = document.querySelector('.cp2-needle').style.transform.match(/rotate\((-?[\d.]+)deg\)/); return { landed: Number(c.dataset.landed), steps: Number(c.dataset.steps), rot: m ? Number(m[1]) : NaN, pick: [...document.querySelectorAll('.cp2-dir')].findIndex((b) => b.getAttribute('aria-checked') === 'true') }; });
const done = (page) => page.waitForFunction(() => document.querySelector('.cp2-compass').dataset.landed !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/compasspick-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'compasspick', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'compasspick', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'compasspickboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'compasspickboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.cp2-compass');
      await page.waitForTimeout(400);
      await page.locator(`.cp2-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.cp2-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.locator(`.cp2-dir[data-i="${i}"]`).click();
        await page.evaluate(() => { delete document.querySelector('.cp2-compass').dataset.landed; });
        await page.getByRole('button', { name: 'Spin', exact: true }).click();
        await done(page);
        const r = await result(page);
        if (r.pick !== i) throw new Error(`picked ${i} but ${r.pick} is selected`);
        const pointing = ((r.rot % 360) + 360) % 360 / 45;
        if (Math.abs(pointing - r.landed) > 1e-6 && Math.abs(pointing - r.landed - 8) > 1e-6) throw new Error(`needle points at ${pointing} but ${r.landed} lit`);
        if (r.steps !== math.steps(i, r.landed)) throw new Error(`steps ${r.steps} for pick ${i} landing ${r.landed}`);
        const next = await balance(page);
        const expect = math.returnFor(500, i, r.landed, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`pick ${i} landing ${r.landed}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 spins on ${v.route} with a different pick each time, the needle points at the landing and each wallet change equals the math's pay`);
      const small = await page.$$eval('.compasspick button, .compasspick a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((e) => e.h < 44 || e.w < 44));
      check(small.length === 0, 'every control is at least 44 px' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /same return/.test(ptx), 'the Paytable states the ' + v.pct + '% return and that every pick is equal');
      await page.keyboard.press('Escape');
    }
    // the last pick (West, index 7) is remembered after a reload
    await page.goto(base + '#/compasspick', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.cp2-compass');
    check((await result(page)).pick === 7, 'the last pick is remembered after a reload');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/compasspick', { waitUntil: 'load' });
    await rp.waitForSelector('.cp2-compass');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await result(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.pick, r.landed) - 500, 'Space spins, and with reduced motion the needle lands at once and the wallet matches the math');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
