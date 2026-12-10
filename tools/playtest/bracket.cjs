// Bracket playtest (games lane, 2026-12-08), about 30 seconds: deals 12 times on each of Bracket and its Boost at 390 px and checks, for each, that the eight slots hold
// the seeds 1 to 8 once each, that exactly one bar is lit and it is the round in which seeds 1 and 2 meet (computed from their slots by the game's own math), that the
// wallet changed by exactly what the math pays, and that the Paytable states the return. Then Space and reduced motion at 320 px.
// Usage: node tools/playtest/bracket.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'bracket-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const drawOf = (page) => page.evaluate(() => ({ order: [...document.querySelectorAll('.br-slot')].map((e) => Number(e.dataset.seed)), lit: [...document.querySelectorAll('.br-bar.meet')].map((e) => Number(e.dataset.round)) }));
const done = (page) => page.waitForFunction(() => document.querySelector('.br-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 9000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/bracket-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    const seen = new Set();
    for (const v of [{ route: 'bracket', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'bracket', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'bracketboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'bracketboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.br-board');
      await page.waitForTimeout(400);
      await page.locator(`.br-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.br-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 12; i++) {
        await page.evaluate(() => document.querySelector('.br-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await done(page);
        const r = await drawOf(page);
        if ([...r.order].sort().join() !== '1,2,3,4,5,6,7,8') throw new Error('slots ' + r.order);
        const round = math.strongestMeet(r.order);
        seen.add(round);
        if (r.lit.length !== 1 || r.lit[0] !== round) throw new Error(`seeds 1 and 2 meet in round ${round} but the lit bars are ${r.lit}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.order, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`order ${r.order}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 12 deals on ${v.route}, the slots are 1 to 8 once each, one bar lights at the meeting round and each wallet change equals the math's pay`);
      const small = await page.$$eval('.bracket button, .bracket a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /8 of 56/.test(ptx) && /32 of 56/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the exact chances');
      await page.keyboard.press('Escape');
    }
    check(seen.size >= 2, 'more than one meeting round was seen across the deals (' + [...seen] + ')');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/bracket', { waitUntil: 'load' });
    await rp.waitForSelector('.br-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await drawOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.order) - 500, 'Space deals, and with reduced motion the slots arrive at once and pay the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
