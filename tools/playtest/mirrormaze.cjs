// Mirror Maze playtest (games lane, 2026-12-09), about 90 seconds: deals 8 times on each of Mirror Maze and its Boost at 390 px and checks, for each, that the nine cells hold empty, "/" or "\" mirrors,
// that the drawn beam has one corner per bounce plus its two ends and leaves through the edge, that the bounce count shown and the lit pay band are the ones the game's own math finds by following
// the beam, that the cells lit as hit are the mirror cells the beam visits, and that the wallet changed by exactly what the math pays. Then the Paytable, then Space and reduced motion at 320 px.
// Usage: node tools/playtest/mirrormaze.cjs [screenshotDir]
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'mirrormaze-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => ({
  cells: [...document.querySelectorAll('.mm-cell')].map((e) => Number(e.dataset.v)),
  hit: [...document.querySelectorAll('.mm-cell.hit')].map((e) => Number(e.dataset.i)),
  pts: (document.querySelector('.mm-beam').getAttribute('points') || '').trim().split(/\s+/).map((p) => p.split(',').map(Number)),
  total: document.querySelector('.mm-total').textContent,
  band: document.querySelector('.mm-board').dataset.rank,
  lit: [...document.querySelectorAll('.mm-band.on')].map((e) => Number(e.dataset.b)),
}));
const done = (page) => page.waitForFunction(() => document.querySelector('.mm-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 25000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/mirrormaze-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'mirrormaze', pays: math.PAYS, wild: math.WILD_PAYS, pct: 96 }, { route: 'mirrormazeboost', pays: math.BOOST_PAYS, wild: math.BOOST_WILD_PAYS, pct: 102 }]) {
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.mm-board');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(outDir, v.route + '-ready-390.png') });
      for (const risk of ['calm', 'wild']) {
        // a fresh ₿100 wallet for each table: sixteen ₿5 deals on a table that pays nothing most of the time could otherwise drain it and stop a deal from starting
        // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
        const here = page.url();
        await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
        await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
        await page.goto(here, { waitUntil: 'load' });
        await page.waitForSelector('.mm-board');
        await page.waitForTimeout(400);
        await page.locator(`.mm-riskbtn[data-risk="${risk}"]`).click();
        check(await page.locator(`.mm-riskbtn[data-risk="${risk}"]`).getAttribute('aria-checked') === 'true', `${v.route}: ${risk} is selected`);
        const table = risk === 'wild' ? v.wild : v.pays;
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.mm-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await done(page);
        const r = await readOf(page);
        if (r.cells.length !== 9 || r.cells.some((t) => ![0, 1, 2].includes(t))) throw new Error('cells ' + r.cells);
        const t = math.trace(r.cells);
        if (r.pts.length !== t.bounces + 2) throw new Error(`cells ${r.cells}: the beam has ${r.pts.length} points, expected ${t.bounces + 2}`);
        const last = r.pts[r.pts.length - 1];
        if (r.pts[0][0] !== -24 || !(last[0] === -24 || last[0] === 324 || last[1] === -24 || last[1] === 324)) throw new Error(`cells ${r.cells}: the beam does not run edge to edge: ${JSON.stringify(r.pts)}`);
        const want = [...new Set(t.visits.filter((v) => v.mirror).map((v) => v.row * 3 + v.col))].sort((a, b) => a - b);
        if (r.hit.slice().sort((a, b) => a - b).join() !== want.join()) throw new Error(`cells ${r.cells}: lit mirrors ${r.hit}, the beam visits ${want}`);
        const word = t.bounces === 0 ? 'A straight shot: 0 bounces' : `Bounces: ${t.bounces}`;
        if (r.total !== word) throw new Error(`cells ${r.cells}: text "${r.total}", expected "${word}"`);
        if (Number(r.band) !== math.bandOf(t.bounces) || r.lit.length !== 1 || r.lit[0] !== math.bandOf(t.bounces)) throw new Error(`cells ${r.cells}: band ${r.band} / lit ${r.lit}, expected ${math.bandOf(t.bounces)}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.cells, table) - 500;
        if (next - wallet !== expect) throw new Error(`cells ${r.cells}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} with the ${risk} table: the beam, the lit mirrors, the band and each wallet change match the math`);
      }
      const small = await page.$$eval('.mirrormaze button, .mirrormaze a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /of 19,683/.test(ptx) && /6,372 of 19,683/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/mirrormaze', { waitUntil: 'load' });
    await rp.waitForSelector('.mm-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.cells) - 500, 'Space deals, and with reduced motion the result shows at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
