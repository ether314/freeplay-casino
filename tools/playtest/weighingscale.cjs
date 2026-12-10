// Weighing Scale playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Weighing Scale and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the weights on each pan are the recorded placement, that the pan totals and the tip are the math's, that the beam is tilted toward the heavier pan, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/weighingscale.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'weighingscale-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.wsc-board');
  const pan = (side) => [...document.querySelectorAll(`.wsc-pan[data-side="${side}"] .wsc-weight`)].map((e) => Number(e.dataset.w)).sort((x, y) => x - y);
  return { placement: Number(b.dataset.placement), sides: b.dataset.sides, left: Number(b.dataset.left), right: Number(b.dataset.right), tip: Number(b.dataset.tip), l: pan('L'), r: pan('R'), totals: [...document.querySelectorAll('.wsc-total')].map((e) => Number(e.textContent)), tilt: parseFloat(getComputedStyle(document.querySelector('.wsc-beam')).getPropertyValue('--tilt')), counter: document.querySelector('.wsc-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.wsc-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/weighingscale-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'weighingscale', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'weighingscale', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'weighingscaleboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'weighingscaleboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.wsc-board');
      await page.waitForTimeout(400);
      await page.locator(`.wsc-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.wsc-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.wsc-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.wsc-board.done') && document.querySelector('.wsc-board').dataset.tip !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (!(r.placement >= 0 && r.placement < 1024)) throw new Error('bad placement ' + r.placement);
        const w = math.weighOf(r.placement);
        const sides = math.sidesOf(r.placement);
        const wantL = sides.map((sd, i) => (sd === 'L' ? i + 1 : 0)).filter(Boolean), wantR = sides.map((sd, i) => (sd === 'R' ? i + 1 : 0)).filter(Boolean);
        if (r.l.join() !== wantL.join() || r.r.join() !== wantR.join()) throw new Error(`placement ${r.placement}: pans ${r.l}|${r.r}, the math says ${wantL}|${wantR}`);
        if (r.left !== w.left || r.right !== w.right || r.tip !== w.tip || r.totals.join() !== `${w.left},${w.right}`) throw new Error(`placement ${r.placement}: totals ${r.left},${r.right} tip ${r.tip}, the math says ${w.left},${w.right} tip ${w.tip}`);
        if (w.tip % 2 === 0 || w.left + w.right !== 55) throw new Error('impossible tip');
        if (r.tilt * (w.right - w.left) <= 0) throw new Error(`the beam tilt ${r.tilt} does not lean to the heavier pan (${w.right - w.left})`);
        if (!r.counter.startsWith(`Tip: ${w.tip} to the ${w.heavier === 'R' ? 'right' : 'left'}`)) throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.placement, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`placement ${r.placement} (tip ${r.tip}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every lit run is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.weighingscale button, .weighingscale a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /1,024/.test(ptx) && /236 of 1,024/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/weighingscale', { waitUntil: 'load' });
    await rp.waitForSelector('.wsc-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.placement) - 500, 'Space deals, and with reduced motion the weights arrive at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
