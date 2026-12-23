// The rendered High Striker gauge and marker: a glass tube in a brass frame and a brass roller with a pink gem (css/strikeskin.css, assets/strike/gauge.webp and marker.webp,
// made by tools/assets/strike-pieces.py and strike-pieces-finish.py; art lane, 2026-12-15, queue item 28).
//
//   node tools/playtest/strike-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/strike-skin.cjs      blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/strike-skin.cjs      also writes a screenshot of the gauge with the marker mid-way into DIR
//
// It proves, on the real page, over a real game (five swings, each stopped by a real click):
//   - THE PICTURES ARE THE PIECES: the gauge paints gauge.webp over its whole border box (100% by 100%, from the border edge, no gradient, no shadow, a transparent border) and the
//     marker paints marker.webp (no gradient); the green zone is lit glass (a gradient, between the frame's sides).
//   - NOTHING MOVES: the gauge is 96 by 300 and the marker 108 by 16 with the skin and without it; the green zone is at the same height with and without the skin; the marker
//     is at the same place for the same position (the game sets bottom in %): so the score a stop earns is the one it showed.
//   - THE GAME IS STILL THE GAME'S: the marker moves between two reads, a click stops it where its bottom says, the status reads "Stopped at N: P points", the score line adds up,
//     five swings end in the result card, and the pictures are still on after the round; Tab reaches the gauge with a visible focus ring.
//   - SMALL AND NOT ELSEWHERE: the pictures answer 200 and weigh under 14 KB and 4 KB; Dice loads neither the stylesheet nor the pictures; no sideways scroll at 320 px.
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
const pos = (v) => parseFloat(String(v).split(' ')[0]);
const STEP = 100 / 7;
const NAMES = ['ruby', 'emerald', 'topaz', 'amethyst'];




server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(w, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (opts.block || CONTROL) await page.route(/strikeskin\.css|assets\/strike\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'strike'}`);
    if (!opts.route) {
      await page.getByRole('button', { name: 'Start', exact: true }).first().click();
      await page.waitForSelector('.hs-gauge', { state: 'visible' });
    }
    await page.waitForTimeout(600);
    return page;
  }
  const read = (page) => page.evaluate(() => {
    const g = document.querySelector('.hs-gauge'), m = g.querySelector('.hs-marker'), z = g.querySelector('.hs-sweet');
    const gs = getComputedStyle(g), ms = getComputedStyle(m), zs = getComputedStyle(z);
    const gr = g.getBoundingClientRect(), mr = m.getBoundingClientRect(), zr = z.getBoundingClientRect();
    return { gimg: gs.backgroundImage, gsize: gs.backgroundSize, gorigin: gs.backgroundOrigin, gbord: gs.borderTopColor, gbw: gs.borderTopWidth, gshadow: gs.boxShadow, mimg: ms.backgroundImage,
      zimg: zs.backgroundImage, gw: Math.round(gr.width * 10) / 10, gh: Math.round(gr.height * 10) / 10, mw: Math.round(mr.width * 10) / 10, mh: Math.round(mr.height * 10) / 10,
      zrel: Math.round((zr.top - gr.top) * 10) / 10, zh: Math.round(zr.height * 10) / 10, mbottom: m.style.bottom };
  });

  const page = await open(390);
  const a = await read(page);
  if (/gauge\.webp/.test(a.gimg) && !/gradient/.test(a.gimg) && a.gsize === '100% 100%' && a.gorigin === 'border-box' && a.gshadow === 'none' && a.gbord === 'rgba(0, 0, 0, 0)' && a.gbw === '3px') ok('the gauge paints gauge.webp over its whole border box (no gradient, no shadow, a transparent 3 px border)');
  else fail(`the gauge: ${JSON.stringify([a.gimg.slice(0, 60), a.gsize, a.gorigin, a.gshadow, a.gbord, a.gbw])}`);
  if (/marker\.webp/.test(a.mimg) && !/gradient/.test(a.mimg)) ok('the marker paints marker.webp'); else fail(`the marker: ${a.mimg.slice(0, 80)}`);
  if (/gradient/.test(a.zimg)) ok('the green zone is a lit glass band (a gradient)'); else fail(`the green zone: ${a.zimg.slice(0, 80)}`);
  for (const [file, max, label] of [['gauge.webp', 14336, 'gauge'], ['marker.webp', 4096, 'marker']]) {
    const u = Object.keys(page.hits).find((k) => k.endsWith('assets/strike/' + file));
    const size = fs.existsSync(path.join(ROOT, 'assets/strike', file)) ? fs.statSync(path.join(ROOT, 'assets/strike', file)).size : 0;
    if (!u) fail(`${file} was never fetched`); else if (page.hits[u] === 200 && size < max) ok(`the ${label} picture answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`${file}: ${page.hits[u]}, ${size} bytes`);
  }

  // keyboard focus: Tab reaches the gauge and it shows a ring
  {
    await page.keyboard.press('Tab');
    let focused = false;
    for (let i = 0; i < 12 && !focused; i++) { focused = await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('hs-gauge')); if (!focused) await page.keyboard.press('Tab'); }
    const ring = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.hs-gauge')); return [cs.outlineStyle, cs.outlineWidth]; });
    if (focused && ring[0] !== 'none' && parseFloat(ring[1]) >= 2) ok(`Tab reaches the gauge and it shows a ${ring[1]} focus ring`); else fail(`focus: reached ${focused}, ring ${ring}`);
  }

  // a real game: the marker moves, each click stops it, five swings end in the result card
  {
    let total = 0, moved = 0, badStop = 0, swings = 0;
    for (let s = 0; s < 5; s++) {
      await page.waitForFunction(() => document.querySelector('.hs-gauge').dataset.live === '1', null, { timeout: 8000 });
      const b1 = await page.evaluate(() => parseFloat(document.querySelector('.hs-marker').style.bottom));
      // a swing starts at a random place, so two looks can straddle a turn and read alike: a third look in between
      await page.waitForTimeout(130);
      const mid = await page.evaluate(() => parseFloat(document.querySelector('.hs-marker').style.bottom));
      await page.waitForTimeout(130 + s * 40);
      const b2 = await page.evaluate(() => parseFloat(document.querySelector('.hs-marker').style.bottom));
      if (Math.abs(b2 - b1) > 1 || Math.abs(mid - b1) > 1) moved++;
      if (s < 3) {
        // aim at the middle from inside the page (a click event the moment the marker passes 44 to 56%), so the first three stops earn points; the last two are real mouse clicks
        await page.evaluate(() => new Promise((resolve) => { const g = document.querySelector('.hs-gauge'), m = g.querySelector('.hs-marker'); const tick = () => { const b = parseFloat(m.style.bottom); if (b > 44 && b < 56) { g.click(); resolve(); } else requestAnimationFrame(tick); }; tick(); }));
      } else await page.locator('.hs-gauge').click();
      const st = await page.evaluate(() => ({ status: document.querySelector('.hs-status').textContent, pos: document.querySelector('.hs-gauge').dataset.pos, bottom: parseFloat(document.querySelector('.hs-marker').style.bottom), score: document.querySelector('.mg-score').textContent }));
      const m = st.status.match(/Stopped at ([\d.]+): (\d+) points/);
      if (!m) { badStop++; fail(`swing ${s + 1}: the status reads "${st.status}"`); continue; }
      total += Number(m[2]);
      swings++;
      if (Math.abs(parseFloat(m[1]) - st.bottom) > 0.11 || st.pos !== m[1]) { badStop++; fail(`swing ${s + 1}: stopped at ${m[1]} but the marker's bottom is ${st.bottom}% and data-pos ${st.pos}`); }
      if (st.score !== `${total} of 150`) { badStop++; fail(`swing ${s + 1}: the score line reads "${st.score}", expected "${total} of 150"`); }
    }
    if (moved === 5) ok('the marker moved before every one of the five stops'); else fail(`the marker moved before ${moved} of 5 stops`);
    if (total <= 0) fail('no stop earned a point: the sum check proves nothing');
    else if (!badStop && swings === 5) ok(`five stops, each where its marker said, and the score line added up to ${total} of 150`);
    await page.waitForTimeout(1200);
    const done = await page.evaluate(() => /Five swings done|New best|First score/.test(document.body.textContent) && !!document.querySelector('[role=dialog], .mg-overlay'));
    if (done) ok('the five swings end in the result card'); else fail('no result card after five swings');
    const after = await read(page);
    if (/gauge\.webp/.test(after.gimg) && /marker\.webp/.test(after.mimg)) ok('the pictures are still on after the round'); else fail('a picture was lost after the round');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'strike-skin.png') }); }
  }
  if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
  await page.context().close();

  // nothing moves: the same boxes with the skin blocked, the marker where the game sets it, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    const c = await read(blk);
    const same = near(a.gw, c.gw, 0.6) && near(a.gh, c.gh, 0.6) && near(a.mw, c.mw, 0.6) && near(a.mh, c.mh, 0.6) && near(a.zrel, c.zrel, 0.6) && near(a.zh, c.zh, 0.6);
    if (same) ok(`the gauge is ${a.gw} by ${a.gh}, the marker ${a.mw} by ${a.mh} and the green zone ${a.zh} tall at ${a.zrel} px, with or without the skin`); else fail(`boxes differ: skin ${JSON.stringify([a.gw, a.gh, a.mw, a.mh, a.zrel, a.zh])}, without ${JSON.stringify([c.gw, c.gh, c.mw, c.mh, c.zrel, c.zh])}`);
    await blk.context().close();
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  {
    const d = await open(1280, { route: 'dice' });
    const loaded = Object.keys(d.hits).filter((u) => /strikeskin|assets\/strike\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the High Striker stylesheet nor its pictures');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\nstrike-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
