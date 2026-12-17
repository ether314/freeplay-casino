// Sealed Bid playtest (games lane, 2026-12-16), about a minute: plays 12 rounds on each of Sealed Bid and its Boost (every bid four times), at 390 px, and checks after each round that the house card, the result (win, tie or loss), the pays shown on
// the bid buttons and the wallet change match the math, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// Usage: node tools/playtest/sealedbid.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'sealedbid-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.sbd-board'); const c = [...document.querySelectorAll('.sbd-card')].map((e) => e.textContent); return { n: Number(b.dataset.outcome), bid: Number(b.dataset.bid), house: Number(b.dataset.house), result: b.dataset.result, cards: c }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/sealedbid-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'sealedbid', pays: math.PAYS, pct: 96 }, { route: 'sealedbidboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.sbd-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      const seen = { win: 0, tie: 0, lose: 0 };
      for (let i = 0; i < 12; i++) {
        const bi = i % 3;
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.sbd-board').dataset.outcome !== undefined && !document.querySelector('.sbd-bid').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        for (let k = 0; k < 3; k++) { const t = await page.locator(`.sbd-bid[data-i="${k}"] b`).innerText(); const want = '×' + v.pays[k].toLocaleString('en-US', { minimumFractionDigits: v.pays[k] % 1 ? 2 : 0, maximumFractionDigits: 2 }); if (t !== want) throw new Error(`bid ${math.BIDS[k]}: pay shown ${t}, expected ${want}`); }
        await page.locator(`.sbd-bid[data-i="${bi}"]`).click();
        await page.waitForFunction(() => document.querySelector('.sbd-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        if (!(r.n >= 0 && r.n < 6)) throw new Error('bad outcome ' + r.n);
        const res = math.resultOf(bi, r.n);
        if (r.bid !== math.BIDS[bi] || r.house !== math.houseOf(r.n) || r.result !== res || r.cards[0] !== String(r.house) || r.cards[1] !== String(r.bid)) throw new Error(`outcome ${r.n} bid ${math.BIDS[bi]}: house ${r.house}, result ${r.result} (math ${res}), cards ${r.cards}`);
        seen[res]++;
        const next = await balance(page);
        const expect = math.returnFor(500, bi, r.n, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`outcome ${r.n} bid ${math.BIDS[bi]}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'sealedbid') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 12 rounds on ${v.route} (every bid four times: ${seen.win} wins, ${seen.tie} ties, ${seen.lose} losses), each card, pay shown and wallet change equals the math's`);
      const small = await page.$$eval('.sealedbid button, .sealedbid a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /6 equally/.test(ptx) && /You bid/.test(ptx) && /tie/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every bid');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/sealedbid', { waitUntil: 'load' });
    await page.waitForSelector('.sbd-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.sbd-bid').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/sealedbid', { waitUntil: 'load' });
    await rp.waitForSelector('.sbd-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.sbd-bid').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.sbd-bid[data-i="2"]').click();
    await rp.waitForFunction(() => document.querySelector('.sbd-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, 2, rr.n) - 500, 'with reduced motion the house card turns at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
