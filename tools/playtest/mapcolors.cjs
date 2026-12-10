// Map Colors playtest (games lane, 2026-12-09), about 90 seconds: deals 8 times on each of Map Colors and its Boost at 390 px and checks, for each, that the touching lines drawn are exactly the map's
// pairs, that the coloring shown is proper (no touching regions share a color) and uses exactly as many colors as the game's own math says the map needs, that the text and the lit pay band agree, and that
// the wallet changed by exactly what the math pays. Then the Paytable, then Space and reduced motion at 320 px. Usage: node tools/playtest/mapcolors.cjs [screenshotDir]
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>reset</title>'); return; } // a bare page for resetting the wallet
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'mapcolors-'));
const balance = (page) => page.evaluate(() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; });
const readOf = (page) => page.evaluate(() => ({
  edges: [...document.querySelectorAll('.mc-edge.on')].map((e) => Number(e.dataset.k)),
  colors: [...document.querySelectorAll('.mc-node')].map((e) => Number(e.dataset.color)),
  map: Number(document.querySelector('.mc-board').dataset.map),
  need: Number(document.querySelector('.mc-board').dataset.colors),
  total: document.querySelector('.mc-total').textContent,
  lit: [...document.querySelectorAll('.mc-band.on')].map((e) => Number(e.dataset.b)),
}));
const done = (page) => page.waitForFunction(() => document.querySelector('.mc-board.done') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 25000 });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const math = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/mapcolors-math.js')).href);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    fs.mkdirSync(outDir, { recursive: true });
    for (const v of [{ route: 'mapcolors', pays: math.PAYS, wild: math.WILD_PAYS, pct: 96 }, { route: 'mapcolorsboost', pays: math.BOOST_PAYS, wild: math.BOOST_WILD_PAYS, pct: 102 }]) {
      await page.goto(base + '#/' + v.route, { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.mc-board');
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(outDir, v.route + '-ready-390.png') });
      for (const risk of ['calm', 'wild']) {
        // a fresh ₿100 wallet for each table: sixteen ₿5 deals on a table that pays nothing most of the time could otherwise drain it and stop a deal from starting
        // reset the wallet from a bare same-origin page: reloading the game page itself lets its unload save overwrite the reset
        const here = page.url();
        await page.goto(base + 'reset-wallet', { waitUntil: 'load' });
        await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
        await page.goto(here, { waitUntil: 'load' });
        await page.waitForSelector('.mc-board');
        await page.waitForTimeout(400);
        await page.locator(`.mc-riskbtn[data-risk="${risk}"]`).click();
        check(await page.locator(`.mc-riskbtn[data-risk="${risk}"]`).getAttribute('aria-checked') === 'true', `${v.route}: ${risk} is selected`);
        const table = risk === 'wild' ? v.wild : v.pays;
      let wallet = await balance(page);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(() => document.querySelector('.mc-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await done(page);
        const r = await readOf(page);
        if (!(r.map >= 0 && r.map < 32768)) throw new Error('map ' + r.map);
        const want = math.edgesOf(r.map).map((e) => math.PAIRS.findIndex((p) => p[0] === e[0] && p[1] === e[1]));
        if (r.edges.join() !== want.join()) throw new Error(`map ${r.map}: lines ${r.edges}, the pairs are ${want}`);
        const need = math.colorsNeeded(r.map);
        if (r.need !== need) throw new Error(`map ${r.map}: shows ${r.need} colors, the math says ${need}`);
        if (r.colors.some((c) => !(c >= 0 && c < need)) || new Set(r.colors).size !== need) throw new Error(`map ${r.map}: coloring ${r.colors} does not use exactly ${need} colors`);
        for (const [a, b] of math.edgesOf(r.map)) if (r.colors[a] === r.colors[b]) throw new Error(`map ${r.map}: touching regions ${a} and ${b} share color ${r.colors[a]}`);
        if (r.total !== `${need} color${need === 1 ? '' : 's'} needed`) throw new Error(`map ${r.map}: text "${r.total}"`);
        if (r.lit.length !== 1 || r.lit[0] !== math.bandOf(need)) throw new Error(`map ${r.map}: lit band ${r.lit}, expected ${math.bandOf(need)}`);
        const next = await balance(page);
        const expect = math.returnFor(500, r.map, table) - 500;
        if (next - wallet !== expect) throw new Error(`map ${r.map}: wallet moved ${next - wallet}, the math says ${expect}`);
        wallet = next;
        if (i === 0) await page.screenshot({ path: path.join(outDir, v.route + '-390.png') });
      }
      console.log(`ok: 8 deals on ${v.route} with the ${risk} table: lines, coloring, band and each wallet change match the math`);
      }
      const small = await page.$$eval('.mapcolors button, .mapcolors a.back', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 12), h: Math.round(e.getBoundingClientRect().height) })).filter((e) => e.h < 44));
      check(small.length === 0, 'every control is at least 44 px tall' + (small.length ? ' ' + JSON.stringify(small) : ''));
      await page.getByRole('button', { name: 'Paytable' }).click();
      await page.waitForSelector('[role="dialog"]');
      const ptx = await page.locator('[role="dialog"]').innerText();
      check(new RegExp('Long-run return is ' + v.pct + '%').test(ptx) && /of 32,768/.test(ptx) && /22,377 of 32,768/.test(ptx), 'the Paytable states the ' + v.pct + '% return and the exact counts');
      await page.keyboard.press('Escape');
    }
    const rc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e.message)));
    await rp.goto(base + '#/mapcolors', { waitUntil: 'load' });
    await rp.waitForSelector('.mc-board');
    await rp.waitForTimeout(400);
    const w0 = await balance(rp);
    await rp.keyboard.press('Space');
    await done(rp);
    const r = await readOf(rp);
    const w1 = await balance(rp);
    check(w1 - w0 === math.returnFor(500, r.map) - 500, 'Space deals, and with reduced motion the result shows at once and pays the math\'s amount');
    await rc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
