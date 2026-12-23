// Scratch Six playtest (games lane, 2026-12-16), about a minute: deals 8 times on each of Scratch Six and its Boost, on both the Calm and the Wild table, at 390 px, scratches the six cells in two orders and checks that the cells drawn are the
// recorded card, that the cells lit gold are the math's, that nothing is paid before the last cell, that the wallet changed by exactly what the game's own math pays, the Paytable text, 44 px taps, that leaving before any scratch returns the stake and leaving after one pays the card,
// and Space plus reduced motion at 320 px.
// Usage: node tools/playtest/scratchsix.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'scratchsix-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const stateOf = (page) => page.evaluate(() => {
  const b = document.querySelector('.scx-board');
  return { card: Number(b.dataset.card), cells: b.dataset.cells, hand: Number(b.dataset.hand), lit: b.dataset.lit, shown: [...document.querySelectorAll('.scx-cell')].map((e) => e.dataset.symbol || '').join(''), glow: [...document.querySelectorAll('.scx-cell')].map((e, i) => (e.classList.contains('scoring') ? i : -1)).filter((x) => x >= 0).join(','), label: document.querySelector('.scx-hand').textContent };
});
const done = (page) => page.waitForFunction(() => document.querySelector('.scx-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/scratchsix-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'scratchsix', pays: math.PAYS, pct: 96, risk: 'calm' }, { route: 'scratchsix', pays: math.WILD_PAYS, pct: 96, risk: 'wild' }, { route: 'scratchsixboost', pays: math.BOOST_PAYS, pct: 102, risk: 'calm' }, { route: 'scratchsixboost', pays: math.BOOST_WILD_PAYS, pct: 102, risk: 'wild' }]) {
      // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
      await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
      await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.waitForSelector('.scx-board');
      await page.waitForTimeout(400);
      await page.locator(`.scx-riskbtn[data-risk="${v.risk}"]`).click();
      check((await page.locator(`.scx-riskbtn[data-risk="${v.risk}"]`).getAttribute('aria-checked')) === 'true', v.route + ': ' + v.risk + ' table selected');
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.scx-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.scx-board').dataset.card !== undefined && [...document.querySelectorAll('.scx-cell')].some((e) => !e.disabled), null, { timeout: 8000 });
        if ((await balance(page)) !== wallet - 500) throw new Error('the stake was not taken at Deal');
        const order = i % 2 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
        for (let k = 0; k < 6; k++) {
          await page.locator(`.scx-cell[data-i="${order[k]}"]`).click();
          if (k < 5 && (await balance(page)) !== wallet - 500) throw new Error('a payout arrived before every cell was scratched');
        }
        await page.waitForFunction(() => document.querySelector('.scx-board.done') && document.querySelector('.scx-board').dataset.hand !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await stateOf(page);
        if (!(r.card >= 0 && r.card < 729)) throw new Error('bad card ' + r.card);
        const cells = math.cardOf(r.card);
        if (r.cells !== cells.join('') || r.shown !== r.cells) throw new Error(`card ${r.card}: cells ${r.cells} / drawn ${r.shown}, the math says ${cells.join('')}`);
        const hand = math.handOf(cells);
        const lit = math.scoringAt(cells).join(',');
        if (r.hand !== hand || r.lit !== lit || r.glow !== lit) throw new Error(`card ${r.card}: hand ${r.hand} lit ${r.lit}/${r.glow}, the math says ${hand} ${lit}`);
        if (r.label !== `Card: ${math.HANDS[hand]}`) throw new Error(`the card label reads "${r.label}"`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.card, v.pays) - 500;
        if (next - wallet !== expect) throw new Error(`card ${r.card} (hand ${r.hand}): wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0 && v.risk === 'calm') await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} (${v.risk}), every card, lit cell and pay is the math's and each wallet change equals the math's pay`);
      const small = await page.$$eval('.scratchsix button, .scratchsix a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /729/.test(ptx) && /180 of 729/.test(ptx) && /Wild pays/.test(ptx), 'the Paytable states the ' + v.pct + '% return, both tables and the exact counts');
      await page.keyboard.press('Escape');
    }
    // leaving before any cell is scratched returns the stake; once a cell shows, leaving pays the card, so a losing card cannot be dropped
    for (const scratches of [0, 2]) {
      await page.goto(base + '#/scratchsix', { waitUntil: 'load' });
      await page.waitForSelector('.scx-board');
      await page.locator('.scx-riskbtn[data-risk="calm"]').click();
      const before = await balance(page);
      await page.getByRole('button', { name: 'Deal', exact: true }).click();
      await page.waitForFunction(() => [...document.querySelectorAll('.scx-cell')].some((e) => !e.disabled), null, { timeout: 8000 });
      const card = Number(await page.locator('.scx-board').getAttribute('data-card'));
      for (let k = 0; k < scratches; k++) await page.locator(`.scx-cell[data-i="${k * 3}"]`).click();
      await page.goto(base + '#/', { waitUntil: 'load' });
      await page.waitForSelector('a.tile');
      await page.waitForTimeout(600);
      const want = scratches ? before - 500 + math.returnFor(500, card) : before;
      check((await balance(page)) === want, scratches ? 'leaving after scratching pays the card as drawn' : 'leaving before any cell is scratched returns the stake');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/scratchsix', { waitUntil: 'load' });
    await rp.waitForSelector('.scx-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    for (let k = 0; k < 6; k++) await rp.keyboard.press('Space');
    await done(rp);
    const r = await stateOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.card) - 500, 'Space deals and scratches each cell, and with reduced motion the card settles at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
