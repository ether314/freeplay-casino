// Rope Knots playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Rope Knots and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the knots shown are a pairing of the 14 ends, that the loops and the loop count are the math's, that the counter and the wallet change equal the math's (the game's own math pays), and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/ropeknots.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'ropeknots-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.rkn-board');
  return { choices: (b.dataset.choices || '').split(',').filter(Boolean).map(Number), ties: b.dataset.ties, loops: Number(b.dataset.loops), tied: [...document.querySelectorAll('.rkn-knot')].map((e) => e.dataset.tie || '').join(' '), loopChips: [...document.querySelectorAll('.rkn-loop')].map((e) => e.dataset.loop), counter: document.querySelector('.rkn-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.rkn-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/ropeknots-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'ropeknots', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'ropeknots', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'ropeknotsboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'ropeknotsboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.rkn-board');
      await page.waitForTimeout(400);
      await page.locator(`.rkn-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.rkn-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.rkn-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.rkn-board.done') && document.querySelector('.rkn-board').dataset.loops !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (r.choices.length !== 7 || r.choices.some((c, i) => !(c >= 0 && c < [13, 11, 9, 7, 5, 3, 1][i]))) throw new Error('bad choices ' + r.choices);
        const pair = math.pairingOf(r.choices);
        const m = math.loopsOf(pair);
        if (r.ties !== m.ties.map(([x, y]) => `${x}-${y}`).join(' ') || r.tied !== r.ties) throw new Error(`choices ${r.choices}: ties ${r.ties} / shown ${r.tied}, the math says ${m.ties.map(([x, y]) => x + '-' + y).join(' ')}`);
        if (new Set(m.ties.flat()).size !== 14) throw new Error('the knots are not a pairing of the 14 ends: ' + r.ties);
        if (r.loops !== m.loops.length || r.loopChips.join() !== m.loops.map((lp) => lp.map((x) => x + 1).join('')).join()) throw new Error(`loops ${r.loops} ${r.loopChips}, the math says ${m.loops.length}`);
        if (r.counter !== `Loops: ${m.loops.length}`) throw new Error(`the counter reads "${r.counter}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.choices, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`choices ${r.choices} (loops ${r.loops}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every replay is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.ropeknots button, .ropeknots a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /135,135/.test(ptx) && /56,448 of 135,135/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/ropeknots', { waitUntil: 'load' });
    await rp.waitForSelector('.rkn-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.choices) - 500, 'Space deals, and with reduced motion the knots arrive at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
