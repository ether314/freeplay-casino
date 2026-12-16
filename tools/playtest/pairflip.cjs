// Pair Flip playtest (games lane, 2026-12-16), about a minute: plays 6 rounds on each of Pair Flip and its Boost (each mode twice, once flipping tiles that win and once other tiles), at 390 px, and checks after each
// round that the layout shown, the tiles flipped, the result and the wallet change match the math, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/pairflip.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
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
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.pfl-board'); return { layout: (b.dataset.layout || '').split('').map(Number), mode: Number(b.dataset.mode), flipped: (b.dataset.flipped || '').split(',').filter(Boolean).map(Number), win: b.dataset.win }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/pairflip-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'pairflip', pays: math.PAYS, pct: 96 }, { route: 'pairflipboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.pfl-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 6; i++) {
        const m = i % 3, k = math.MODES[m], winning = i < 3;
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.pfl-board').dataset.layout !== undefined && !document.querySelector('.pfl-mode').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        const layout = (await page.evaluate(() => document.querySelector('.pfl-board').dataset.layout)).split('').map(Number);
        if (layout.length !== 12 || [0, 1, 2, 3, 4, 5].some((s) => layout.filter((x) => x === s).length !== 2)) throw new Error('the layout is not six symbols twice: ' + layout.join(''));
        await page.locator(`.pfl-mode[data-mode="${m}"]`).click();
        // tiles to flip: a winning choice (a matching pair, plus a third tile or a second pair) or the first k tiles
        const pairOf = (sym) => layout.map((x, ix) => (x === sym ? ix : -1)).filter((ix) => ix >= 0);
        let pick = [0, 1, 2, 3].slice(0, k);
        if (winning) {
          const p0 = pairOf(layout[0]);
          const other = layout.findIndex((x) => x !== layout[0]);
          const p1 = pairOf(layout[other]);
          pick = m === 0 ? p0 : m === 1 ? [...p0, other] : [...p0, ...p1];
        }
        for (const t of pick) await page.locator(`.pfl-tile[data-tile="${t}"]`).click();
        await page.waitForFunction(() => document.querySelector('.pfl-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 8000 });
        const r = await readOf(page);
        const expectWin = math.wins(r.layout, pick, m);
        if (winning && !expectWin) throw new Error('the winning choice did not win: ' + pick.join(','));
        if (r.flipped.join() !== pick.join() || r.mode !== k || r.win !== (expectWin ? '1' : '0')) throw new Error(`layout ${r.layout.join('')} flipped ${r.flipped} mode ${r.mode} win ${r.win}, the math says win ${expectWin}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.layout, pick, m, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`mode ${k}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 3 && v.route === 'pairflip') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 6 rounds on ${v.route} (each mode, winning and other tiles), each result and wallet change equals the math's`);
      const small = await page.$$eval('.pairflip button, .pairflip a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /Flip 4/.test(ptx) && /You win if/.test(ptx) && /whichever mode/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every mode');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/pairflip', { waitUntil: 'load' });
    await page.waitForSelector('.pfl-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.pfl-mode').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/pairflip', { waitUntil: 'load' });
    await rp.waitForSelector('.pfl-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.pfl-mode').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.pfl-mode[data-mode="0"]').click();
    await rp.locator('.pfl-tile[data-tile="0"]').click();
    await rp.locator('.pfl-tile[data-tile="1"]').click();
    await rp.waitForFunction(() => document.querySelector('.pfl-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.layout, [0, 1], 0) - 500, 'with reduced motion the flips resolve at once and pay the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
