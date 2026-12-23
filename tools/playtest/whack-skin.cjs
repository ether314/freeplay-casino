// The rendered Whack-a-Gem pits and bomb: a rocky pit with a front lip the item rises from behind, and an iron bomb (css/whackskin.css, assets/whack/holes.webp and assets/pieces/bomb.webp, made
// by tools/assets/whack-pieces.py and whack-pieces-finish.py; art lane, 2026-12-15, queue item 27).
//
//   node tools/playtest/whack-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/whack-skin.cjs      blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/whack-skin.cjs      also writes a screenshot of the board with items up into DIR
//
// It proves, on the real page, over a real round (items come up, are hit, and a bomb is waited for):
//   - THE PICTURES ARE THE HOLES: each of the nine holes paints holes.webp (200% wide, none of the game's gradient) at its pit picture, and its ::after paints the same sheet at
//     the lip picture, over the whole hole, above the item (z-index 2) and out of the way of taps; the old shadow ellipse is hidden.
//   - THE ITEM RISES FROM BEHIND THE LIP: an item that is up runs the 0.14 s wgRise animation; with reduced motion it does not.
//   - THE BOMB IS A PICTURE: a bomb that is up paints bomb.webp on a square box and keeps the game's blinking spark as a round dot; Catch's bombs are not touched.
//   - THE GAME IS STILL THE GAME'S: hitting an up hole scores (the HUD score rises, a popup shows, the hole is empty).
//   - NOTHING MOVES: a hole is the same size with the skin as without, and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the sheets answer 200 and weigh under 14 KB and 8 KB; Dice and Catch load neither the stylesheet nor the pictures.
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
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (opts.block || CONTROL) await page.route(/whackskin\.css|assets\/whack\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'whack'}`);
    if (!opts.route) {
      await page.getByRole('button', { name: 'Start', exact: true }).first().click();
      await page.waitForSelector('.wg-hole', { state: 'visible' });
    }
    await page.waitForTimeout(500);
    return page;
  }
  const upItem = (page, bomb) => page.waitForFunction((bomb) => document.querySelector(bomb ? '.wg-hole.up .wg-item.bomb' : '.wg-hole.up .wg-item:not(.bomb)'), bomb, { timeout: 30000 }).then(() => true, () => false);
  const readHoles = (page) => page.evaluate(() => [...document.querySelectorAll('.wg-hole')].map((el) => {
    const cs = getComputedStyle(el), af = getComputedStyle(el, '::after'), mound = getComputedStyle(el.querySelector('.wg-mound')), r = el.getBoundingClientRect(), ar = af;
    return { img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, shadow: cs.boxShadow, aimg: af.backgroundImage, apos: af.backgroundPosition, asize: af.backgroundSize, az: af.zIndex, apos2: af.position, aev: af.pointerEvents, aw: af.width, mound: mound.display, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  }));
  const isPit = (c) => /holes\.webp/.test(c.img) && !/gradient/.test(c.img) && /^200%/.test(c.size) && near(pos(c.posx), 0, 0.03) && c.shadow === 'none';
  const isLip = (c) => /holes\.webp/.test(c.aimg) && near(pos(c.apos), 100, 0.03) && /^200%/.test(c.asize) && c.az === '2' && c.apos2 === 'absolute' && c.aev === 'none' && near(parseFloat(c.aw), c.w, 0.6);

  const page = await open(390);
  const holes = await readHoles(page);
  if (holes.length !== 9) fail(`${holes.length} holes, expected 9`);
  else if (holes.every(isPit)) ok('nine holes, each painting the pit picture of holes.webp (200% wide, no gradient, no shadow)'); else fail(`the holes do not paint the pit: ${JSON.stringify(holes.slice(0, 1).map((c) => [c.img.slice(0, 60), c.size, c.posx, c.shadow]))}`);
  if (holes.every(isLip)) ok('each hole draws the lip over itself (::after: the lip picture, the hole\'s width, z-index 2, no pointer events)'); else fail(`the lip is wrong: ${JSON.stringify(holes.slice(0, 1).map((c) => [c.aimg.slice(0, 60), c.apos, c.az, c.apos2, c.aev, c.aw, c.w]))}`);
  if (holes.every((c) => c.mound === 'none')) ok('the old shadow ellipse is hidden'); else fail('the shadow ellipse still shows');
  const box = holes[0];
  const sheetOk = (file, max, label, dir = 'assets/whack') => {
    const u = Object.keys(page.hits).find((k) => k.endsWith(dir + '/' + file));
    const size = fs.statSync(path.join(ROOT, dir, file)).size;
    if (!u) fail(`${file} was never fetched`); else if (page.hits[u] === 200 && size < max) ok(`the ${label} sheet answers 200 and weighs ${(size / 1024).toFixed(1)} KB`); else fail(`${file}: ${page.hits[u]}, ${size} bytes`);
  };
  sheetOk('holes.webp', 14336, 'pits');

  // a real round: a gem or crown comes up, it rises with wgRise, and a hit scores
  {
    if (!(await upItem(page, false))) fail('no gem or crown came up in 30 s');
    else {
      const a = await page.evaluate(() => { const it = document.querySelector('.wg-hole.up .wg-item:not(.bomb)'); const cs = getComputedStyle(it); return { name: cs.animationName, dur: cs.animationDuration }; });
      if (/wgRise/.test(a.name) && a.dur === '0.14s') ok(`an item that is up runs ${a.name} (${a.dur})`); else fail(`an item that is up runs "${a.name}" ${a.dur}, expected wgRise 0.14s`);
    }
    let scored = false;
    for (let t = 0; t < 12 && !scored; t++) {
      if (!(await upItem(page, false))) break;
      const r = await page.evaluate(() => {
        const sc = document.querySelector('.mg-score'), before = Number(sc.textContent);
        const hole = document.querySelector('.wg-hole.up .wg-item:not(.bomb)')?.closest('.wg-hole');
        if (!hole) return null;
        hole.click();
        return { before, after: Number(sc.textContent), pop: !!hole.querySelector('.wg-pop'), empty: !hole.classList.contains('up') };
      });
      if (r && r.after > r.before && r.pop && r.empty) scored = true;
    }
    if (scored) ok('hitting an up hole scores, shows its popup and empties the hole'); else fail('a hit on an up hole did not score with a popup');
  }
  // the bomb: wait for one
  {
    if (!(await upItem(page, true))) fail('no bomb came up in 30 s');
    else {
      const b = await page.evaluate(() => {
        const el = document.querySelector('.wg-hole.up .wg-item.bomb .wg-bomb'), cs = getComputedStyle(el), af = getComputedStyle(el, '::after'), r = el.getBoundingClientRect();
        return { img: cs.backgroundImage, radius: cs.borderRadius, square: Math.abs(r.width - r.height) < 0.6, dot: af.borderRadius, anim: af.animationName };
      });
      if (/bomb\.webp/.test(b.img) && b.square && b.radius === '0px') ok('a bomb that is up paints bomb.webp on a square box'); else fail(`the bomb: ${JSON.stringify(b)}`);
      await page.waitForTimeout(300);
      sheetOk('bomb.webp', 8192, 'bomb', 'assets/pieces');
      if (b.dot === '50%' && /wg-spark/.test(b.anim)) ok('the game\'s own blinking spark stays, as a round dot at the fuse tip'); else fail(`the spark: radius ${b.dot}, animation ${b.anim}`);
    }
  }
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    for (let i = 0; i < 40; i++) { const n = await page.evaluate(() => document.querySelectorAll('.wg-hole.up').length); if (n >= 3) break; await page.waitForTimeout(100); }
    const b = await page.locator('.wg-grid').boundingBox();
    await page.screenshot({ path: path.join(SHOTS, 'whack-skin.png'), clip: { x: Math.max(0, b.x - 16), y: b.y - 12, width: Math.min(390, b.width + 32), height: b.height + 24 } });
  }
  if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
  await page.context().close();

  // reduced motion: the item does not animate
  {
    const rm = await open(390, { reduced: true });
    if (await upItem(rm, false)) {
      const name = await rm.evaluate(() => getComputedStyle(document.querySelector('.wg-hole.up .wg-item')).animationName);
      if (name === 'none') ok('reduced motion: an item that is up does not animate'); else fail(`reduced motion: the item runs ${name}`);
    } else fail('reduced motion: no item came up');
    await rm.context().close();
  }

  // the same size with the skin blocked, and no sideways scroll at 320
  {
    const blk = await open(390, { block: true });
    const c = (await readHoles(blk))[0];
    if (near(box.w, c.w, 0.6) && near(box.h, c.h, 0.6)) ok(`a hole is ${box.w} by ${box.h} with or without the skin`); else fail(`a hole is ${box.w} by ${box.h} with the skin and ${c.w} by ${c.h} without`);
    await blk.context().close();
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  for (const route of ['dice', 'catch']) {
    const d = await open(1280, { route });
    const loaded = Object.keys(d.hits).filter((u) => /whackskin|assets\/whack\//.test(u));
    if (loaded.length) fail(`${route} loaded ${loaded.join(', ')}`); else ok(`${route} loads neither the Whack-a-Gem stylesheet nor its pictures`);
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\nwhack-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
