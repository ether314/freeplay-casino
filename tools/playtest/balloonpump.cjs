// Balloon Pump playtest (games lane, 2026-12-16), about a minute: plays 6 rounds on each of Balloon Pump and its Boost (every target once), at 390 px, and checks after each round that the pumps shown, the result and the
// wallet change match the math, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/balloonpump.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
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
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.blp-board'); return { pop: Number(b.dataset.pop), target: Number(b.dataset.target), pumps: Number(b.dataset.pumps), win: b.dataset.win, count: document.querySelector('.blp-count').textContent }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/balloonpump-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'balloonpump', pays: math.PAYS, pct: 96 }, { route: 'balloonpumpboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.blp-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let ti = 0; ti < 6; ti++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.blp-board').dataset.pop !== undefined && !document.querySelector('.blp-target').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        await page.locator(`.blp-target[data-target="${ti}"]`).click();
        await page.waitForFunction(() => document.querySelector('.blp-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        const k = math.TARGETS[ti];
        const win = math.wins(r.pop, ti);
        if (r.target !== k || r.pumps !== Math.min(r.pop, k) || r.win !== (win ? '1' : '0')) throw new Error(`pop ${r.pop} target ${k}: shown target ${r.target} pumps ${r.pumps} win ${r.win}, the math says pumps ${Math.min(r.pop, k)} win ${win}`);
        if (!(r.pop >= 1 && r.pop <= 24)) throw new Error('bad pop ' + r.pop);
        const next = await balance(page);
        const expect = math.returnFor(500, r.pop, ti, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`pop ${r.pop} target ${k}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (ti === 2 && v.route === 'balloonpump') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 6 rounds on ${v.route} (every target once), each result and wallet change equals the math's`);
      const small = await page.$$eval('.balloonpump button, .balloonpump a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /24 equally/.test(ptx) && /You go for/.test(ptx) && /22 pumps/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every target');
      await page.keyboard.press('Escape');
    }
    // a lost round plays 'lose' once and no click on the pop: the only clicks are the pump ticks, one per 4 pumps
    await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
    await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
    await page.goto(base + '#/balloonpump', { waitUntil: 'load' });
    await page.waitForSelector('.blp-board');
    await page.waitForTimeout(400);
    let lostRound = null;
    for (let i = 0; i < 30 && !lostRound; i++) {
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForFunction(() => !document.querySelector('.blp-target').disabled, null, { timeout: 8000 });
      await page.evaluate(() => { window.__sfxLog = []; }); // after Deal, whose own click is not the pop
      await page.locator('.blp-target[data-target="5"]').click(); // the 22-pump target loses on any pop up to 22
      await page.waitForFunction(() => document.querySelector('.blp-board.done'), null, { timeout: 8000 });
      const rr = await readOf(page);
      const names = await page.evaluate(() => window.__sfxLog.map((e) => e.name));
      if (rr.win === '0') lostRound = { pumps: rr.pumps, clicks: names.filter((n) => n === 'click').length, loses: names.filter((n) => n === 'lose').length };
    }
    check(lostRound && lostRound.clicks === Math.floor(lostRound.pumps / 4) && lostRound.loses === 1, 'a lost round plays lose once and no click on the pop' + (lostRound ? ` (pumps ${lostRound.pumps}, clicks ${lostRound.clicks}, lose ${lostRound.loses})` : ' (no lost round in 30 deals)'));
    // leaving mid-round returns the stake
    await page.goto(base + '#/balloonpump', { waitUntil: 'load' });
    await page.waitForSelector('.blp-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.blp-target').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/balloonpump', { waitUntil: 'load' });
    await rp.waitForSelector('.blp-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.blp-target').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.blp-target[data-target="0"]').click();
    await rp.waitForFunction(() => document.querySelector('.blp-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.pop, 0) - 500, 'with reduced motion the balloon resolves at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
