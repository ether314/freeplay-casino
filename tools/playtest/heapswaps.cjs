// Heap Swaps playtest (games lane, 2026-12-10), about a minute: deals 8 times on each of Heap Swaps and its Boost, on both the Calm and the Wild table, at 390 px and
// checks that the seven keys are 1 to 7 once each, that the drawn heap is the math's (every place holds the key the math puts there, and every parent is smaller
// than its children), that the swap count shown is the math's, that the wallet changed by exactly what the game's own math pays, and that the Paytable states the return. Then Space and
// reduced motion at 320 px.
// Usage: node tools/playtest/heapswaps.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'heapswaps-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.hp-board');
  const nodes = [...document.querySelectorAll('.hp-node')].map((e) => ({ slot: Number(e.dataset.slot), k: Number(e.dataset.k) })).sort((x, y) => x.slot - y.slot);
  return { keys: [...document.querySelectorAll('.hp-key')].map((e) => Number(e.textContent)), order: (b.dataset.order || '').split(',').map(Number), swaps: Number(b.dataset.swaps), heap: (b.dataset.heap || '').split(',').map(Number), drawn: nodes.map((n) => n.k), counter: document.querySelector('.hp-count').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.hp-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/heapswaps-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'heapswaps', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'heapswaps', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'heapswapsboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'heapswapsboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.hp-board');
      await page.waitForTimeout(400);
      await page.locator(`.hp-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.hp-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.hp-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.hp-board.done') && document.querySelector('.hp-board').dataset.order && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if ([...r.keys].sort().join() !== '1,2,3,4,5,6,7') throw new Error('keys ' + r.keys);
        if (r.keys.join() !== r.order.join()) throw new Error(`keys ${r.keys} differ from the recorded order ${r.order}`);
        const want = math.build(r.order).heap;
        if (r.heap.join() !== want.join()) throw new Error(`order ${r.order}: heap ${r.heap}, the math says ${want}`);
        if (r.drawn.join() !== want.join()) throw new Error(`order ${r.order}: the drawn places hold ${r.drawn}, the math says ${want}`);
        for (let c = 1; c < 7; c++) if (r.drawn[(c - 1) >> 1] > r.drawn[c]) throw new Error(`the drawn heap breaks the heap rule: ${r.drawn}`);
        if (r.swaps !== math.swapsFor(r.order)) throw new Error(`order ${r.order}: shown swaps ${r.swaps}, the math says ${math.swapsFor(r.order)}`);
        if (r.counter !== 'Swaps: ' + r.swaps) throw new Error(`the counter reads "${r.counter}" for ${r.swaps} swaps`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.order, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`order ${r.order} (${r.swaps} swaps): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every heap is drawn as the math builds it and each wallet change equals the math's pay`);
      const small = await page.$$eval('.heapswaps button, .heapswaps a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /5,040/.test(ptx) && /2,242 of 5,040/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/heapswaps', { waitUntil: 'load' });
    await rp.waitForSelector('.hp-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.order) - 500, 'Space deals, and with reduced motion the heap arrives at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
