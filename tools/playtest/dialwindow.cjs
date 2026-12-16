// Dial Window playtest (games lane, 2026-12-16), about a minute: plays 10 rounds on each of Dial Window and its Boost (every width twice, at different start sectors, once changing the width before the start), at 390 px,
// and checks after each round that the stop, the window and the result match the math, the wallet change, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/dialwindow.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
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
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.dwn-board'); return { stop: Number(b.dataset.stop), width: Number(b.dataset.width), start: Number(b.dataset.start), win: b.dataset.win, won: [...document.querySelectorAll('.dwn-sector')].findIndex((c) => c.classList.contains('won') || c.classList.contains('lost')), windowMarks: [...document.querySelectorAll('.dwn-sector')].map((c, i) => (c.classList.contains('window') ? i : -1)).filter((i) => i >= 0).join(',') }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/dialwindow-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'dialwindow', pays: math.PAYS, pct: 96 }, { route: 'dialwindowboost', pays: math.BOOST_PAYS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.dwn-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 10; i++) {
        const wi = i % 5, w = math.WIDTHS[wi], start = (i * 5 + 2) % 12;
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.dwn-board').dataset.stop !== undefined && !document.querySelector('.dwn-width').disabled, null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        if (i >= 5) await page.locator(`.dwn-width[data-width="${(wi + 1) % 5}"]`).click(); // change the width before the start
        await page.locator(`.dwn-width[data-width="${wi}"]`).click();
        await page.waitForFunction(() => !document.querySelector('.dwn-sector').disabled, null, { timeout: 8000 });
        await page.locator(`.dwn-sector[data-sector="${start}"]`).click();
        await page.waitForFunction(() => document.querySelector('.dwn-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        const inside = math.inWindow(r.stop, start, wi);
        const marks = Array.from({ length: w }, (_, k) => (start + k) % 12).sort((x, y) => x - y).join(',');
        if (r.width !== w || r.start !== start || r.win !== (inside ? '1' : '0') || r.won !== r.stop) throw new Error(`stop ${r.stop} window ${w} from ${start}: shown width ${r.width} start ${r.start} win ${r.win} marked ${r.won}, the math says win ${inside}`);
        if (r.windowMarks !== marks) throw new Error(`the window is marked on ${r.windowMarks}, expected ${marks}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.stop, start, wi, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`stop ${r.stop} window ${w} from ${start}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'dialwindow') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 10 rounds on ${v.route} (every width twice), each window, stop and wallet change equals the math's`);
      const small = await page.$$eval('.dialwindow button, .dialwindow a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /12 equally/.test(ptx) && /Window/.test(ptx) && /6 sectors/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every width');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/dialwindow', { waitUntil: 'load' });
    await page.waitForSelector('.dwn-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.dwn-width').disabled, null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/dialwindow', { waitUntil: 'load' });
    await rp.waitForSelector('.dwn-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => !document.querySelector('.dwn-width').disabled, null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    await rp.locator('.dwn-width[data-width="4"]').click();
    await rp.locator('.dwn-sector[data-sector="3"]').click();
    await rp.waitForFunction(() => document.querySelector('.dwn-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, rr.stop, 3, 4) - 500, 'with reduced motion the pointer stops at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
