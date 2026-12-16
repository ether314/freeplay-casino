// Next Card playtest (games lane, 2026-12-16), about a minute: plays 12 rounds on each of Next Card and its Boost (every first card and call), at 390 px, and checks after each round that the outcome, the champion
// and the result match the math, the wallet change, the Paytable text, 44 px taps, that leaving mid-round returns the stake, and Space plus reduced motion at 320 px.
// 
// Usage: node tools/playtest/nextcard.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'nextcard-'));

const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => { const b = document.querySelector('.nxc-board'); const cards = [...document.querySelectorAll('.nxc-card')].map((e) => e.textContent); return { first: Number(b.dataset.first), call: Number(b.dataset.call), next: Number(b.dataset.next), win: b.dataset.win, cards, on: [...document.querySelectorAll('.nxc-call')].map((e, c) => (e.classList.contains('off') ? -1 : c)).filter((c) => c >= 0) }; });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/nextcard-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'nextcard', table: math.PAY_BY_WINS, pct: 96 }, { route: 'nextcardboost', table: math.BOOST_BY_WINS, pct: 102 }]) {
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.nxc-board');
      await page.waitForTimeout(400);
      let wallet = await balance(page);
      for (let i = 0; i < 12; i++) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.nxc-board').dataset.first !== undefined && [...document.querySelectorAll('.nxc-call')].some((e) => !e.disabled), null, { timeout: 8000 });
        const afterDeal = await balance(page);
        if (afterDeal !== wallet - 500) throw new Error(`the stake was not taken at Deal: ${wallet} to ${afterDeal}`);
        const first = await page.$eval('.nxc-board', (b) => Number(b.dataset.first));
        const open = await page.$$eval('.nxc-call', (els) => els.filter((e) => !e.disabled).map((e) => Number(e.dataset.call)));
        if (JSON.stringify(open) !== JSON.stringify(math.offered(first))) throw new Error(`first ${first}: offered ${open}, the math says ${math.offered(first)}`);
        const shownCard = await page.$eval('.nxc-card', (e) => e.textContent);
        if (shownCard !== String(first + 1)) throw new Error(`first card shows ${shownCard}, outcome says ${first + 1}`);
        for (const c of open) {
          const txt = await page.locator(`.nxc-call[data-call="${c}"] b`).innerText();
          const want = '×' + v.table[math.winsFor(first, c)].toLocaleString('en-US', { minimumFractionDigits: v.table[math.winsFor(first, c)] % 1 ? 2 : 0, maximumFractionDigits: 2 });
          if (txt !== want) throw new Error(`first ${first} call ${c}: pay shown ${txt}, expected ${want}`);
        }
        const c = open[i % open.length];
        await page.locator(`.nxc-call[data-call="${c}"]`).click();
        await page.waitForFunction(() => document.querySelector('.nxc-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
        const r = await readOf(page);
        const win = math.calls(first, r.next, c);
        if (r.first !== first || r.call !== c || r.cards[1] !== String(r.next + 1) || r.win !== (win ? '1' : '0')) throw new Error(`first ${first} call ${c}: next ${r.next}, cards ${r.cards}, win ${r.win}, the math says win ${win}`);
        const next = await balance(page);
        const n = first + 4 * r.next;
        const expect = math.returnFor(500, n, c, v.table) - 500;
        if (next - wallet !== expect) throw new Error(`first ${first} next ${r.next} call ${c}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 7 && v.route === 'nextcard') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 12 rounds on ${v.route} (every first card, every call on offer), each card and wallet change equals the math's`);
      const small = await page.$$eval('.nextcard button, .nextcard a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /4 equally/.test(ptx) && /A call that/.test(ptx) && /Wins on 2 of 4/.test(ptx), 'the Paytable states the ' + v.pct + '% return for every player');
      await page.keyboard.press('Escape');
    }
    // leaving mid-round returns the stake
    await page.goto(base + '#/nextcard', { waitUntil: 'load' });
    await page.waitForSelector('.nxc-board');
    const before = await balance(page);
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForFunction(() => [...document.querySelectorAll('.nxc-call')].some((e) => !e.disabled), null, { timeout: 8000 });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    await page.waitForTimeout(600);
    check((await balance(page)) === before, 'leaving after Deal and before the reveal returns the stake');
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/nextcard', { waitUntil: 'load' });
    await rp.waitForSelector('.nxc-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await rp.waitForFunction(() => [...document.querySelectorAll('.nxc-call')].some((e) => !e.disabled), null, { timeout: 8000 });
    check((await balance(rp)) === w0 - 500, 'Space deals and takes the stake');
    const f0 = await rp.$eval('.nxc-board', (b) => Number(b.dataset.first));
    const c0 = math.offered(f0)[0];
    await rp.locator(`.nxc-call[data-call="${c0}"]`).click();
    await rp.waitForFunction(() => document.querySelector('.nxc-board.done'), null, { timeout: 8000 });
    const rr = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, f0 + 4 * rr.next, c0) - 500, 'with reduced motion the next card turns at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
