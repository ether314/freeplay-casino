// Frog Pond playtest (games lane, 2026-12-16), about a minute: plays 15 rounds on each of Frog Pond and its Boost (every pad three times), at 390 px, and checks after each round that the pads lit and the landings, the pays shown on the pad buttons
// and the wallet change match the math, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// Usage: node tools/playtest/frogpond.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'frogpond-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.frg-board'); return { seq: Number(b.dataset.seq), pick: Number(b.dataset.pick), lands: b.dataset.lands, win: b.dataset.win, lit: [...document.querySelectorAll('.frg-pad.landed')].map((e) => e.dataset.pad).join(',') }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/frogpond-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'frogpond', pays: math.PAYS, pct: 96 }, { route: 'frogpondboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.frg-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 15; i++) {
        const bi = i % 5;
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.frg-board').dataset.seq !== undefined && !document.querySelector('.frg-bet').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        for (let k = 0; k < 5; k++) { const t = await page.locator(`.frg-bet[data-i="${k}"] b`).innerText(); const want = '×' + v.pays[k].toLocaleString('en-US', { minimumFractionDigits: v.pays[k] % 1 ? 2 : 0, maximumFractionDigits: 2 }); if (t !== want) throw new Error(`pad ${math.OFFERED[k]}: pay shown ${t}, expected ${want}`); }
        await page.locator(`.frg-bet[data-i="${bi}"]`).click();
        await page.waitForFunction(() => document.querySelector('.frg-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        if (!(r.seq >= 0 && r.seq < 16)) throw new Error('bad sequence ' + r.seq);
        const lands = math.landingsOf(r.seq);
        const win = lands.includes(math.OFFERED[bi]);
        if (r.pick !== math.OFFERED[bi] || r.lands !== lands.join(',') || r.lit !== [...new Set(lands)].sort((x, y) => x - y).join(',') || r.win !== (win ? '1' : '0')) throw new Error(`sequence ${r.seq} pad ${math.OFFERED[bi]}: lands ${r.lands} (math ${lands}), lit ${r.lit}, win ${r.win}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.seq, bi, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`sequence ${r.seq} pad ${math.OFFERED[bi]}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'frogpond') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 15 rounds on ${v.route} (every pad three times), each landing, pay shown and wallet change equals the math's`);
      const small = await page.$$eval('.frogpond button, .frogpond a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /16 equally/.test(ptx) && /You choose/.test(ptx) && /Pads 3, 4 and 5/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every pad');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/frogpond', { waitUntil: 'load' });
    await page.waitForSelector('.frg-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.frg-bet').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/frogpond', { waitUntil: 'load' });
    await rp.waitForSelector('.frg-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.frg-bet').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.frg-bet[data-i="2"]').click();
    await rp.waitForFunction(() => document.querySelector('.frg-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.seq, 2) - 500, 'with reduced motion the frog hops at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
