// Hint Shop playtest (games lane, 2026-12-16), about a minute: plays 10 rounds on each of Hint Shop and its Boost (every hint at least three times), at 390 px, and checks after each round that the outcome, the champion
// and the result match the math, the wallet change, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/hintshop.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'hintshop-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.hnt-board'); return { face: Number(b.dataset.face), hint: Number(b.dataset.hint), shown: Number(b.dataset.shown), guess: Number(b.dataset.guess), win: b.dataset.win, cup: document.querySelector('.hnt-cup').textContent, open: [...document.querySelectorAll('.hnt-face')].filter((e) => !e.classList.contains('off')).map((e) => Number(e.dataset.face)) }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/hintshop-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'hintshop', pays: math.PAYS, pct: 96 }, { route: 'hintshopboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.hnt-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 10; i++) {
        const bk = i % 3; // hint bought
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.hnt-board').dataset.face !== undefined && !document.querySelector('.hnt-hint').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        await page.locator(`.hnt-hint[data-hint="${bk}"]`).click();
        await page.waitForFunction(() => [...document.querySelectorAll('.hnt-face')].some((e) => !e.disabled), null, { timeout: 8000 });
        const openNow = await page.$$eval('.hnt-face', (els) => els.filter((e) => !e.disabled).map((e) => Number(e.dataset.face)));
        const face = await page.$eval('.hnt-board', (b) => Number(b.dataset.face));
        const want = math.candidates(bk, math.hintValue(bk, face));
        if (JSON.stringify(openNow) !== JSON.stringify(want)) throw new Error(`face ${face} hint ${bk}: open faces ${openNow}, the math says ${want}`);
        // guess the right face on every third round, otherwise another open face
        const g = i % 3 === 0 ? face : (want.find((f) => f !== face) ?? face);
        await page.locator(`.hnt-face[data-face="${g}"]`).click();
        await page.waitForFunction(() => document.querySelector('.hnt-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        const win = g === face;
        if (r.hint !== bk || r.shown !== math.hintValue(bk, face) || r.guess !== g || r.cup !== String(face + 1) || r.win !== (win ? '1' : '0')) throw new Error(`face ${face} hint ${bk} guess ${g}: shown hint ${r.hint} value ${r.shown} guess ${r.guess} cup ${r.cup} win ${r.win}`);
        const next = await balance(page);
        const expect = math.returnFor(500, face, bk, g, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`face ${face} hint ${bk} guess ${g}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'hintshop') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 10 rounds on ${v.route} (every hint at least three times), each hint, cup and wallet change equals the math's`);
      const small = await page.$$eval('.hintshop button, .hintshop a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /6 equally/.test(ptx) && /You buy/.test(ptx) && /Odd or even/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every hint');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/hintshop', { waitUntil: 'load' });
    await page.waitForSelector('.hnt-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.hnt-hint').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/hintshop', { waitUntil: 'load' });
    await rp.waitForSelector('.hnt-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.hnt-hint').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.hnt-hint[data-hint="2"]').click();
    await rp.waitForFunction(() => [...document.querySelectorAll('.hnt-face')].some((e) => !e.disabled), null, { timeout: 8000 });
    const fc = await rp.$eval('.hnt-board', (b) => Number(b.dataset.face));
    await rp.locator(`.hnt-face[data-face="${fc}"]`).click();
    await rp.waitForFunction(() => document.querySelector('.hnt-board.done'), null, { timeout: 8000 });
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, fc, 2, fc) - 500, 'with reduced motion the cup lifts at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
