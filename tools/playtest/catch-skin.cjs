// The rendered Gem Catch basket: a gold-rimmed wicker bowl (css/catchskin.css, assets/catch/basket.webp, made by tools/assets/catch-pieces.py and catch-pieces-finish.py;
// art lane, 2026-12-15, queue item 29).
//
//   node tools/playtest/catch-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/catch-skin.cjs      blocks the stylesheet and the picture; the check must FAIL
//   SHOTS=DIR node tools/playtest/catch-skin.cjs      also writes a screenshot of the field with the basket under a gem into DIR
//
// It proves, on the real page, over a real round (the basket follows the pointer and the arrow keys, and a gem is caught):
//   - THE PICTURE IS THE BASKET: it paints basket.webp over its whole box (100% by 100%, no gradient, square corners, no box shadow, a drop shadow instead).
//   - NOTHING MOVES: the basket is 74 by 22 with the skin and without it, so the catch zone the game computes is the one drawn.
//   - THE GAME IS STILL THE GAME'S: the arrow keys slide the basket (the game's transform changes), the pointer puts it under a falling gem, a catch scores (+10) and the
//     score line shows it; the picture is still on afterwards.
//   - SMALL AND NOT ELSEWHERE: the picture answers 200 and weighs under 6 KB; Dice and Whack-a-Gem load neither the stylesheet nor the picture; no sideways scroll at 320 px.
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
    if (opts.block || CONTROL) await page.route(/catchskin\.css|assets\/catch\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'catch'}`);
    if (!opts.route) {
      await page.getByRole('button', { name: 'Start', exact: true }).first().click();
      await page.waitForSelector('.gc-basket', { state: 'visible' });
    }
    await page.waitForTimeout(600);
    return page;
  }
  const read = (page) => page.evaluate(() => {
    const el = document.querySelector('.gc-basket'), cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { img: cs.backgroundImage, size: cs.backgroundSize, radius: cs.borderTopLeftRadius, shadow: cs.boxShadow, filter: cs.filter, will: cs.willChange, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, tf: cs.transform };
  });
  const tx = (tf) => { const m = String(tf).match(/matrix\(([^)]+)\)/); return m ? parseFloat(m[1].split(',')[4]) : NaN; };

  const page = await open(390);
  const a = await read(page);
  if (/basket\.webp/.test(a.img) && !/gradient/.test(a.img) && a.size === '100% 100%' && a.radius === '0px' && a.shadow === 'none' && /drop-shadow/.test(a.filter)) ok('the basket paints basket.webp over its whole box (no gradient, square corners, no box shadow, a drop shadow)');
  else fail(`the basket: ${JSON.stringify([a.img.slice(0, 60), a.size, a.radius, a.shadow, a.filter])}`);
  if (a.will === 'transform') ok('the game\'s own will-change: transform is still there'); else fail(`will-change is ${a.will}`);
  {
    const u = Object.keys(page.hits).find((k) => k.endsWith('assets/catch/basket.webp'));
    const size = fs.existsSync(path.join(ROOT, 'assets/catch/basket.webp')) ? fs.statSync(path.join(ROOT, 'assets/catch/basket.webp')).size : 0;
    if (!u) fail('basket.webp was never fetched'); else if (page.hits[u] === 200 && size < 6144) ok(`the picture answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`basket.webp: ${page.hits[u]}, ${size} bytes`);
  }

  // the arrow keys slide the basket
  {
    await page.locator('.gc-field').focus();
    const x0 = tx((await read(page)).tf);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(350);
    await page.keyboard.up('ArrowRight');
    const x1 = tx((await read(page)).tf);
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(250);
    await page.keyboard.up('ArrowLeft');
    const x2 = tx((await read(page)).tf);
    if (x1 > x0 + 10 && x2 < x1 - 5) ok(`the arrow keys slide the basket (${x0.toFixed(0)} to ${x1.toFixed(0)} to ${x2.toFixed(0)} px)`); else fail(`the arrow keys did not slide it: ${x0}, ${x1}, ${x2}`);
  }
  // a real catch: put the pointer under a falling gem until the score shows +10
  {
    const box = await page.locator('.gc-field').boundingBox();
    let caught = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 40000 && !caught) {
      const it = await page.evaluate(() => {
        const els = [...document.querySelectorAll('.gc-item:not(.bomb):not(.hit)')];
        if (!els.length) return null;
        els.sort((p, q) => q.getBoundingClientRect().top - p.getBoundingClientRect().top);
        const r = els[0].getBoundingClientRect();
        return { x: r.left + r.width / 2, score: Number(document.querySelector('.mg-score').textContent) };
      });
      if (it) {
        if (it.score >= 10) { caught = true; break; }
        await page.mouse.move(Math.min(box.x + box.width - 5, Math.max(box.x + 5, it.x)), box.y + box.height - 40);
      }
      await page.waitForTimeout(40);
    }
    const score = await page.evaluate(() => Number(document.querySelector('.mg-score').textContent));
    if (caught || score >= 10) ok(`a gem was caught by moving the basket under it (the score line reads ${score})`); else fail(`no gem was caught in 40 s (score ${score})`);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'catch-skin.png') }); }
    const after = await read(page);
    if (/basket\.webp/.test(after.img)) ok('the picture is still on after the catch'); else fail('the picture was lost');
  }
  if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
  await page.context().close();

  // nothing moves: the same box with the skin blocked, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    const c = await read(blk);
    if (near(a.w, c.w, 0.6) && near(a.h, c.h, 0.6)) ok(`the basket is ${a.w} by ${a.h} with or without the skin`); else fail(`the basket is ${a.w} by ${a.h} with the skin and ${c.w} by ${c.h} without`);
    await blk.context().close();
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  for (const route of ['dice', 'whack']) {
    const d = await open(1280, { route });
    const loaded = Object.keys(d.hits).filter((u) => /catchskin|assets\/catch\//.test(u));
    if (loaded.length) fail(`${route} loaded ${loaded.join(', ')}`); else ok(`${route} loads neither the Gem Catch stylesheet nor its picture`);
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ncatch-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
