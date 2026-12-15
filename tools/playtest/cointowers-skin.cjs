// The rendered Coin Towers coin (css/cointowersskin.css, assets/cointowers/coin.webp, made by tools/assets/cointower-coin.py and cointower-coin-finish.py; art lane,
// 2026-12-15, queue item 20).
//
//   node tools/playtest/cointowers-skin.cjs              run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/cointowers-skin.cjs    blocks the stylesheet and the picture; the check must FAIL
//   SHOTS=DIR node tools/playtest/cointowers-skin.cjs    also writes a screenshot of the board after a round into DIR
//
// It proves, on the real pages (Coin Towers and Coin Towers Boost), over real rounds:
//   - THE PICTURE IS THE COIN: every coin in every pile (six, after each of two deals) paints coin.webp stretched over its box, with none of the game's gradient, and no border.
//   - THE RAIL: the baseline under the piles is gold.
//   - NOTHING MOVES: a coin's box is the same size with the skin as without, the piles are still six columns, and the board still reads "Six empty piles" to a reader.
//   - SMALL AND NOT ELSEWHERE: the picture answers 200 and is under 6 KB; there is no sideways scroll at 320 px; Dice loads neither file.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const SHOTS = process.env.SHOTS || '';
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);
const near = (a, b, t) => Math.abs(a - b) <= t;

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, block) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (block || CONTROL) await page.route(/cointowersskin\.css|assets\/cointowers\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForSelector(route === 'dice' ? 'body' : '.cot-col');
    await page.waitForTimeout(400);
    return page;
  }
  async function deal(page) {
    await page.getByRole('button', { name: 'Deal', exact: true }).click();
    await page.waitForTimeout(600);
    await page.waitForFunction(() => !document.querySelector('.btn-primary.big')?.disabled, null, { timeout: 90000 });
    await page.waitForTimeout(300);
  }
  const coins = (page) => page.evaluate(() => [...document.querySelectorAll('.cot-coin')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { img: cs.backgroundImage, size: cs.backgroundSize, border: cs.borderTopWidth, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  }));

  for (const route of ['cointowers', 'cointowersboost']) {
    const page = await open(route, 390, false);
    let n = 0;
    for (let round = 0; round < 2; round++) {
      await deal(page);
      const cs = await coins(page);
      n += cs.length;
      if (cs.length !== 6) fail(`${route}: ${cs.length} coins after a deal, expected 6`);
      const bad = cs.filter((c) => !/coin\.webp/.test(c.img) || /gradient/.test(c.img) || !/^100%/.test(c.size) || c.border !== '0px');
      if (bad.length) fail(`${route}: ${bad.length} of ${cs.length} coins do not paint the rendered coin (e.g. ${bad[0].img.slice(0, 60)}, size ${bad[0].size}, border ${bad[0].border})`);
    }
    if (!failures.some((f) => f.startsWith(route + ': ') && /coins? /.test(f))) ok(`${route}: all ${n} coins over two deals paint coin.webp`);
    const rail = await page.evaluate(() => getComputedStyle(document.querySelector('.cot-cols')).borderBottomColor);
    if (!/227, 180, 94/.test(rail)) fail(`${route}: the rail is ${rail}, expected gold`); else ok(`${route}: the rail is gold (${rail})`);
    const state = await page.evaluate(() => ({ cols: document.querySelectorAll('.cot-col').length, label: document.querySelector('.cot-board')?.getAttribute('aria-label'), role: document.querySelector('.cot-board')?.getAttribute('role') }));
    if (state.cols !== 6 || state.role !== 'img' || !/piles/.test(state.label || '')) fail(`${route}: the board is ${JSON.stringify(state)}`); else ok(`${route}: six piles, and the board still reads "${state.label}"`);
    const st = page.hits['/assets/cointowers/coin.webp'];
    const bytes = fs.statSync(path.join(ROOT, 'assets', 'cointowers', 'coin.webp')).size;
    if (st !== 200) fail(`${route}: assets/cointowers/coin.webp answered ${st}`);
    else if (bytes > 6000) fail(`${route}: coin.webp is ${bytes} bytes, over 6000`);
    else ok(`${route}: coin.webp answered 200 (${bytes} bytes)`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    if (SHOTS) await page.locator('.cot-board').screenshot({ path: path.join(SHOTS, `cointowers-${route}-390.png`) });
    await page.context().close();

    const narrow = await open(route, 320, false);
    const sw = await narrow.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${route}: ${sw}px of sideways scroll at 320 px`); else ok(`${route}: no sideways scroll at 320 px`);
    await narrow.context().close();
  }

  // a coin's box is the same size with the skin blocked
  {
    const a = await open('cointowers', 1280, false);
    await deal(a);
    const ca = (await coins(a))[0];
    await a.context().close();
    const b = await open('cointowers', 1280, true);
    await deal(b);
    const cb = (await coins(b))[0];
    await b.context().close();
    if (near(ca.w, cb.w, 0.6) && near(ca.h, cb.h, 0.6)) ok(`a coin is ${ca.w} by ${ca.h} with or without the skin`); else fail(`a coin is ${ca.w} by ${ca.h} with the skin and ${cb.w} by ${cb.h} without`);
  }

  {
    const d = await open('dice', 1280, false);
    const loaded = Object.keys(d.hits).filter((u) => /cointowersskin|assets\/cointowers\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Coin Towers stylesheet nor its coin');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ncointowers-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
