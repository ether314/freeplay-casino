// The rendered Gem Dig field: earth tiles, dug pits, a lit pit and a cut diamond (css/gemdigskin.css, assets/gemdig/*.webp, made by tools/assets/gemdig-pieces.py and
// gemdig-pieces-finish.py; art lane, 2026-12-15, queue item 23).
//
//   node tools/playtest/gemdig-skin.cjs                 run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/gemdig-skin.cjs       blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/gemdig-skin.cjs       also writes a screenshot of the field after a full round into DIR
//
// It proves, on the real page, over real rounds played to the end (twelve digs, or all three gems):
//   - THE PICTURES ARE THE CELLS: before the first dig all 25 cells paint the earth tile (plates.webp at 0%, 400% wide, none of the game's gradient); after a round a dug empty
//     cell paints the pit (33.333%), a found cell the lit pit (66.667%) and a gem never found the ember pit (100%).
//   - THE DIAMOND: a found cell has a diamond picture over it (diamond.webp, from its ::after) that pops in with normal motion and does not under reduced motion; the game's
//     own gem <img> is still in the cell, only transparent.
//   - NOTHING MOVES: a cell is the same size with the skin as without, the field is 5 across, and there is no sideways scroll at 320 px.
//   - SMALL AND NOT ELSEWHERE: the files answer 200 and weigh under 20 KB together; Dice loads neither.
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

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(w, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (opts.block || CONTROL) await page.route(/gemdigskin\.css|assets\/gemdig\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'dig'}`);
    await page.waitForTimeout(900);
    return page;
  }
  async function start(page) {
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    await page.waitForSelector('button.gd-cell');
    await page.waitForTimeout(300);
  }
  // dig every cell in order until the game ends by itself
  async function playOut(page) {
    const cells = page.locator('button.gd-cell');
    for (let i = 0; i < 25; i++) {
      if (await cells.nth(i).isDisabled()) continue;
      await cells.nth(i).click();
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(500);
  }
  const read = (page) => page.evaluate(() => [...document.querySelectorAll('button.gd-cell')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect(), af = getComputedStyle(el, '::after'), img = el.querySelector('.gd-gem');
    return { cls: el.className, img: cs.backgroundImage, size: cs.backgroundSize, posx: cs.backgroundPosition, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
      afterContent: af.content, afterImg: af.backgroundImage, afterAnim: af.animationName, gem: img ? getComputedStyle(img).opacity : null };
  }));

  // real rounds, until a gem was found and a gem was missed
  const page = await open(390);
  await start(page);
  const first = await read(page);
  if (first.length !== 25) fail(`${first.length} cells, expected 25`);
  const bad0 = first.filter((c) => !/plates\.webp/.test(c.img) || /gradient/.test(c.img) || !near(pos(c.posx), 0, 0.5) || !/^400%/.test(c.size));
  if (bad0.length) fail(`${bad0.length} of ${first.length} undug cells do not paint the earth tile (e.g. ${bad0[0].img.slice(0, 60)} at ${bad0[0].posx}, size ${bad0[0].size})`);
  else ok(`all ${first.length} undug cells paint the earth tile (plates.webp at 0%)`);
  const box = { w: first[0].w, h: first[0].h };
  const seen = { empty: 0, found: 0, missed: 0 };
  let shot = false;
  await page.context().close();
  // a fresh page per round
  async function oneRound() {
    const pg = await open(390);
    await start(pg);
    await playOut(pg);
    const cells = await read(pg);
    if (SHOTS && !shot) { shot = true; await pg.locator('.gd-grid').screenshot({ path: path.join(SHOTS, 'gemdig-390.png') }); }
    const hits = pg.hits, errs = pg.errs;
    await pg.context().close();
    return { cells, hits, errs };
  }
  let lastHits = {};
  for (let round = 0; round < 10 && (!seen.found || !seen.missed || seen.empty < 9); round++) {
    const { cells, hits, errs } = await oneRound();
    lastHits = hits;
    if (errs.length) fail(`page error ${errs[0]}`);
    for (const c of cells) {
      const state = /gd-found/.test(c.cls) ? 'found' : /gd-missed/.test(c.cls) ? 'missed' : /gd-empty/.test(c.cls) ? 'empty' : 'undug';
      if (state === 'undug') continue;
      seen[state]++;
      const want = { empty: 33.333, found: 66.667, missed: 100 }[state];
      if (!/plates\.webp/.test(c.img) || /gradient/.test(c.img) || !near(pos(c.posx), want, 0.5)) fail(`a ${state} cell paints ${c.img.slice(0, 50)} at ${c.posx} (expected plates.webp at ${want}%)`);
      if (state === 'found') {
        if (c.afterContent === 'none' || !/diamond\.webp/.test(c.afterImg)) fail(`a found cell has no diamond picture (::after content ${c.afterContent}, image ${c.afterImg.slice(0, 50)})`);
        if (c.gem === null) fail('a found cell lost the game\'s own gem <img>');
        else if (c.gem !== '0') fail(`the game's own gem <img> is not transparent (opacity ${c.gem})`);
      }
    }
  }
  if (!seen.found || !seen.missed || seen.empty < 9) fail(`rounds showed only ${JSON.stringify(seen)} of empty/found/missed`);
  else if (!failures.length) ok(`real rounds showed ${seen.empty} pits, ${seen.found} found and ${seen.missed} missed cells, each on its own picture, with the diamond over each found one`);
  const sizes = {};
  for (const f of ['plates', 'diamond']) {
    sizes[f] = fs.statSync(path.join(ROOT, 'assets', 'gemdig', f + '.webp')).size;
    if (lastHits[`/assets/gemdig/${f}.webp`] !== 200) fail(`assets/gemdig/${f}.webp answered ${lastHits[`/assets/gemdig/${f}.webp`]}`);
  }
  if (sizes.plates + sizes.diamond > 20000) fail(`the files weigh ${sizes.plates + sizes.diamond} bytes, over 20000`); else ok(`both files answered 200 (${sizes.plates} + ${sizes.diamond} bytes)`);

  // the diamond pops with normal motion and not under reduced motion
  for (const reduce of [false, true]) {
    let anim = null;
    for (let round = 0; round < 10 && anim === null; round++) {
      const pg = await open(390, { reduce });
      await start(pg);
      const cells = pg.locator('button.gd-cell');
      for (let i = 0; i < 25 && anim === null; i++) {
        if (await cells.nth(i).isDisabled()) break;
        await cells.nth(i).click();
        await pg.waitForTimeout(40);
        anim = await pg.evaluate(() => { const c = document.querySelector('.gd-found'); return c ? getComputedStyle(c, '::after').animationName : null; });
      }
      await pg.context().close();
    }
    const tag = `the diamond, ${reduce ? 'reduced motion' : 'normal motion'}`;
    if (anim === null) fail(`${tag}: no gem was found in 10 rounds`);
    else if (reduce) { if (anim !== 'none') fail(`${tag}: animation ${anim}, expected none`); else ok(`${tag}: no pop-in`); }
    else if (!/gdDiamondPop/.test(anim)) fail(`${tag}: animation ${anim}, expected gdDiamondPop`); else ok(`${tag}: pops in (${anim})`);
  }

  // the same cell size with the skin blocked, and no sideways scroll at 320
  {
    const b = await open(390, { block: true });
    await start(b);
    const bc = (await read(b))[0];
    if (near(box.w, bc.w, 0.6) && near(box.h, bc.h, 0.6)) ok(`a cell is ${box.w} by ${box.h} with or without the skin`); else fail(`a cell is ${box.w} by ${box.h} with the skin and ${bc.w} by ${bc.h} without`);
    await b.context().close();
    const n = await open(320);
    await start(n);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  {
    const d = await open(1280, { route: 'dice' });
    const loaded = Object.keys(d.hits).filter((u) => /gemdigskin|assets\/gemdig\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Gem Dig stylesheet nor its pictures');
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\ngemdig-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
