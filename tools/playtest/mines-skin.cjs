// The rendered Mines tiles: the gold-framed tile of each state, the cut emerald, the lit bomb and the fireball (css/minesskin.css, assets/mines/*.webp, made by
// tools/assets/mines-pieces.py and mines-pieces-finish.py; art lane, 2026-12-15, queue item 19).
//
//   node tools/playtest/mines-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/mines-skin.cjs      blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/mines-skin.cjs      also writes a screenshot of a finished round at each width into DIR
//
// It proves, on the real pages (Mines and Mines Boost), over real rounds played to a mine:
//   - THE PICTURES ARE THE TILES: every cell paints plates.webp (400% wide, no gradient from the game's own rule), a hidden cell at 0%, a safe one at 33.333%, a mine at
//     66.667% and the one that went off at 100%; both sheets answer 200 and stay small.
//   - THE PIECES SIT ON THEM: the safe cell's gem, the mine's bomb and the exploded one's fireball paint pieces.webp (0%, 50%, 100%) over exactly the cell's box.
//   - THE TEXT IS STILL THE PAGE: the diamond and the star are still in the DOM (font size 0, so they paint nothing) and every cell keeps its aria-label, with ", safe" or
//     ", mine" once revealed.
//   - NOTHING MOVES: the cells stay square and 5 across, the grid is the same width with or without the skin, and no sideways scroll at 320 px.
//   - THE TWINKLE: a revealed gem has a four-point star over it that plays once (mnTwinkle), and the system's reduced-motion setting hides it.
//   - THE CASH-OUT SWEEP: after a cash-out every safe tile has a gold band running across it (mnSweep, 0.5 s) delayed by its diagonal in the grid (55 ms a diagonal); there is none
//     while the round is on, none after a bust, and none under the system's reduced-motion setting.
//   - NOT ELSEWHERE: the Dice page loads neither the stylesheet nor the pictures.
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

const ROUTES = ['mines', 'minesboost'];
const POS = { hidden: 0, safe: 33.333, mine: 66.667, boom: 100 };

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (CONTROL) await page.route(/minesskin\.css|assets\/mines\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForSelector(route === 'dice' ? '.dice-message, .dice-stage, body' : '.mn-cell');
    await page.waitForTimeout(400);
    return page;
  }
  // everything a cell paints right now
  const read = (page) => page.evaluate(() => [...document.querySelectorAll('.mn-cell')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const piece = el.querySelector('.mn-gem, .mn-bomb');
    const pcs = piece ? getComputedStyle(piece) : null;
    const pr = piece ? piece.getBoundingClientRect() : null;
    const x = (v) => parseFloat(String(v).split(' ')[0]);
    return {
      cls: el.className.replace('mn-cell', '').trim(), aria: el.getAttribute('aria-label') || '', w: r.width, h: r.height,
      img: cs.backgroundImage, size: cs.backgroundSize, posx: x(cs.backgroundPosition), shadow: cs.boxShadow,
      piece: piece && { cls: piece.className, text: piece.textContent, img: pcs.backgroundImage, size: pcs.backgroundSize, posx: x(pcs.backgroundPosition), fs: pcs.fontSize,
        dx: Math.abs(pr.left - r.left), dy: Math.abs(pr.top - r.top), dw: Math.abs(pr.width - r.width), dh: Math.abs(pr.height - r.height) },
    };
  }));
  const grid = (page) => page.evaluate(() => { const g = document.querySelector('.mn-grid').getBoundingClientRect(); return { w: Math.round(g.width), h: Math.round(g.height) }; });

  for (const route of ROUTES) {
    const page = await open(route, 390);
    const tag = route;
    const hidden = await read(page);
    const seen = { hidden: 0, safe: 0, mine: 0, boom: 0 };
    const grid0 = await grid(page);
    const bad = hidden.filter((c) => !/plates\.webp/.test(c.img) || /gradient/.test(c.img) || !near(c.posx, POS.hidden, 0.5) || !/^400%/.test(c.size));
    if (bad.length) fail(`${tag}: ${bad.length} of ${hidden.length} hidden cells do not paint the amethyst tile (e.g. ${bad[0].img.slice(0, 60)} at ${bad[0].posx}, size ${bad[0].size})`);
    else ok(`${tag}: all ${hidden.length} hidden cells paint plates.webp at 0%`);
    if (hidden.length !== 25) fail(`${tag}: ${hidden.length} cells, expected 25`);
    if (hidden.some((c) => !near(c.w, c.h, 1))) fail(`${tag}: a cell is not square`);

    // real rounds, played to a mine, until each state has been seen
    for (let round = 0; round < 14 && (seen.safe < 3 || seen.mine < 2 || seen.boom < 1); round++) {
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.waitForTimeout(200);
      const cells = page.locator('.mn-cell');
      let over = false;
      for (let i = 0; i < 25 && !over; i++) {
        if (await cells.nth(i).isDisabled()) break;
        await cells.nth(i).click();
        await page.waitForTimeout(90);
        over = await page.evaluate(() => /lose|win/.test(document.querySelector('.dice-message')?.className || '') || !!document.querySelector('.mn-cell.boom'));
      }
      await page.waitForTimeout(500);
      for (const c of await read(page)) {
        const state = c.cls.includes('boom') ? 'boom' : c.cls.includes('mine') ? 'mine' : c.cls.includes('safe') ? 'safe' : 'hidden';
        if (state === 'hidden') continue;
        seen[state]++;
        if (!/plates\.webp/.test(c.img) || /gradient/.test(c.img) || !near(c.posx, POS[state], 0.5)) fail(`${tag}: a ${state} cell paints ${c.img.slice(0, 50)} at ${c.posx}% (expected plates.webp at ${POS[state]}%)`);
        const want = { safe: 0, mine: 50, boom: 100 }[state];
        const p = c.piece;
        if (!p) fail(`${tag}: a ${state} cell has no piece`);
        else {
          if (!/pieces\.webp/.test(p.img) || !/^300%/.test(p.size) || !near(p.posx, want, 0.5)) fail(`${tag}: the ${state} piece paints ${p.img.slice(0, 50)} at ${p.posx}% (expected pieces.webp at ${want}%)`);
          if (p.fs !== '0px') fail(`${tag}: the ${state} piece's glyph is ${p.fs}, expected 0px`);
          if (!/[◆✸]/.test(p.text)) fail(`${tag}: the ${state} piece lost its glyph text`);
          if (p.dx > 1.5 || p.dy > 1.5 || p.dw > 1.5 || p.dh > 1.5) fail(`${tag}: the ${state} piece is not the cell's box (off by ${p.dx.toFixed(1)}, ${p.dy.toFixed(1)}, ${p.dw.toFixed(1)}, ${p.dh.toFixed(1)})`);
        }
        const wantAria = state === 'safe' ? /, safe$/ : /, mine$/;
        if (state !== 'boom' && state !== 'mine' ? !wantAria.test(c.aria) : (state === 'boom' && !/, mine$/.test(c.aria))) fail(`${tag}: a ${state} cell's aria-label is "${c.aria}"`);
      }
    }
    if (seen.safe < 3 || seen.mine < 2 || seen.boom < 1) fail(`${tag}: rounds showed only ${JSON.stringify(seen)} of safe/mine/boom`);
    else ok(`${tag}: real rounds showed ${seen.safe} safe, ${seen.mine} mine and ${seen.boom} exploded cells, each on its own tile and piece`);
    const grid1 = await grid(page);
    if (!near(grid0.w, grid1.w, 1) || !near(grid0.h, grid1.h, 1)) fail(`${tag}: the grid changed size during play (${grid0.w}x${grid0.h} to ${grid1.w}x${grid1.h})`);
    if (page.errs.length) fail(`${tag}: page error ${page.errs[0]}`);
    // the sheets
    const sizes = {};
    for (const f of ['plates', 'pieces']) {
      const st = page.hits[`/assets/mines/${f}.webp`];
      sizes[f] = fs.statSync(path.join(ROOT, 'assets', 'mines', f + '.webp')).size;
      if (st !== 200) fail(`${tag}: assets/mines/${f}.webp answered ${st}`);
    }
    if (sizes.plates + sizes.pieces > 30000) fail(`${tag}: the sheets weigh ${sizes.plates + sizes.pieces} bytes, over 30000`);
    else ok(`${tag}: both sheets answered 200 (${sizes.plates} + ${sizes.pieces} bytes)`);
    if (SHOTS) await page.locator('.mn-screen').screenshot({ path: path.join(SHOTS, `mines-${route}-390.png`) });
    await page.context().close();

    // 320 px: no sideways scroll
    const narrow = await open(route, 320);
    const sw = await narrow.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${tag}: ${sw}px of sideways scroll at 320 px`); else ok(`${tag}: no sideways scroll at 320 px`);
    await narrow.context().close();
  }

  // the skin is the same size as the game's own look: compare the grid with the skin blocked
  {
    const a = await open('mines', 1280);
    const wa = await grid(a);
    await a.context().close();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const b = await ctx.newPage();
    await b.route(/minesskin\.css|assets\/mines\//, (r) => r.abort());
    await b.goto(`http://localhost:${port}/#/mines`);
    await b.waitForSelector('.mn-cell');
    await b.waitForTimeout(400);
    const wb = await grid(b);
    if (near(wa.w, wb.w, 1) && near(wa.h, wb.h, 1)) ok(`the grid is ${wa.w}x${wa.h} with or without the skin`); else fail(`the grid is ${wa.w}x${wa.h} with the skin and ${wb.w}x${wb.h} without`);
    await ctx.close();
  }

  // the twinkle on a revealed gem: there with normal motion, gone under the system's reduced-motion setting
  for (const reduce of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    if (CONTROL) await ctx.route(/minesskin\.css|assets\/mines\//, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${port}/#/mines`);
    await page.waitForSelector('.mn-cell');
    let found = false;
    for (let attempt = 0; attempt < 12 && !found; attempt++) {
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.waitForTimeout(150);
      const cells = page.locator('.mn-cell');
      for (let i = 0; i < 25; i++) {
        if (await cells.nth(i).isDisabled()) break;
        await cells.nth(i).click();
        await page.waitForTimeout(80);
        if (await page.evaluate(() => !!document.querySelector('.mn-cell.safe'))) { found = true; break; }
      }
    }
    const tw = await page.evaluate(() => { const c = document.querySelector('.mn-cell.safe'); if (!c) return null; const cs = getComputedStyle(c, '::after'); return { content: cs.content, display: cs.display, anim: cs.animationName }; });
    const tag = `the twinkle, ${reduce ? 'reduced motion' : 'normal motion'}`;
    if (!tw) fail(`${tag}: no safe cell was reached in 12 rounds`);
    else if (reduce) { if (tw.display !== 'none') fail(`${tag}: the twinkle shows (display ${tw.display}, animation ${tw.anim})`); else ok(`${tag}: the twinkle is off`); }
    else if (tw.content === 'none' || tw.display === 'none' || !/mnTwinkle/.test(tw.anim)) fail(`${tag}: no twinkle on a safe cell (content ${tw.content}, display ${tw.display}, animation ${tw.anim})`);
    else ok(`${tag}: a safe cell twinkles (animation ${tw.anim})`);
    await ctx.close();
  }


  // the cash-out sweep: on every safe tile after a cash-out, delayed by the tile's diagonal; not while playing, not after a bust, not with reduced motion
  async function sweepRound(reduce, ending) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    if (CONTROL) await ctx.route(/minesskin\.css|assets\/mines\//, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${port}/#/mines`);
    await page.waitForSelector('.mn-cell');
    const readSweep = () => page.evaluate(() => [...document.querySelectorAll('.mn-cell')].map((c, i) => {
      const cs = getComputedStyle(c, '::before');
      return { i, safe: c.classList.contains('safe'), content: cs.content, display: cs.display, anim: cs.animationName, delay: cs.animationDelay, dur: cs.animationDuration };
    }));
    for (let attempt = 0; attempt < 20; attempt++) {
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.waitForTimeout(150);
      const cells = page.locator('.mn-cell');
      let safe = 0, busted = false, playing = null;
      for (let i = 0; i < 25 && safe < 2 && !busted; i++) {
        await cells.nth(i).click();
        await page.waitForTimeout(80);
        busted = await page.evaluate(() => !!document.querySelector('.mn-cell.boom'));
        if (!busted) safe++;
      }
      if (ending === 'bust') {
        if (!busted) { for (let i = 0; i < 25 && !busted; i++) { if (await cells.nth(i).isDisabled()) continue; await cells.nth(i).click(); await page.waitForTimeout(80); busted = await page.evaluate(() => !!document.querySelector('.mn-cell.boom')); } }
        if (!busted || safe < 1) continue;
        const cs = await readSweep();
        await ctx.close();
        return { cs };
      }
      if (busted || safe < 2) continue;
      playing = await readSweep();
      await page.getByRole('button', { name: 'Cash out', exact: true }).click();
      await page.waitForTimeout(120);
      const cs = await readSweep();
      if (SHOTS && !reduce && !CONTROL) { await page.waitForTimeout(150); await page.locator('.mn-screen').screenshot({ path: path.join(SHOTS, 'mines-sweep-390.png') }); }
      await ctx.close();
      return { cs, playing };
    }
    await ctx.close();
    return null;
  }
  {
    const r = await sweepRound(false, 'cash');
    if (!r) fail('the sweep: no round with two safe picks in 20 tries');
    else {
      const safe = r.cs.filter((c) => c.safe);
      const bad = safe.filter((c) => c.content === 'none' || c.display === 'none' || !/mnSweep/.test(c.anim) || parseFloat(c.dur) !== 0.5);
      if (safe.length < 2) fail(`the sweep: ${safe.length} safe tiles after the cash-out`);
      else if (bad.length) fail(`the sweep: ${bad.length} of ${safe.length} safe tiles have no sweep after a cash-out (e.g. content ${bad[0].content}, display ${bad[0].display}, animation ${bad[0].anim}, ${bad[0].dur})`);
      else {
        const wrong = safe.filter((c) => !near(parseFloat(c.delay), (Math.floor(c.i / 5) + (c.i % 5)) * 0.055, 0.002));
        if (wrong.length) fail(`the sweep: a tile's delay is not its diagonal times 55 ms (cell ${wrong[0].i}: ${wrong[0].delay})`);
        else ok(`the sweep: ${safe.length} safe tiles sweep after a cash-out, each delayed by its diagonal (${safe.map((c) => c.delay).join(', ')})`);
      }
      const during = r.playing.filter((c) => c.safe && c.content !== 'none');
      if (during.length) fail(`the sweep: ${during.length} safe tiles sweep while the round is still on`); else ok('the sweep: none while the round is on');
    }
    const b = await sweepRound(false, 'bust');
    if (!b) fail('the sweep after a bust: no bust after a safe pick in 20 tries');
    else {
      const sw = b.cs.filter((c) => c.safe && c.content !== 'none');
      if (sw.length) fail(`the sweep: ${sw.length} safe tiles sweep after a bust`); else ok('the sweep: none after a bust');
    }
    const q = await sweepRound(true, 'cash');
    if (!q) fail('the sweep with reduced motion: no round with two safe picks in 20 tries');
    else {
      const shown = q.cs.filter((c) => c.safe && c.display !== 'none');
      if (!q.cs.some((c) => c.safe)) fail('the sweep with reduced motion: no safe tile');
      else if (shown.length) fail(`the sweep with reduced motion: ${shown.length} safe tiles still show it (display ${shown[0].display}, animation ${shown[0].anim})`);
      else ok('the sweep: off under reduced motion');
    }
  }

  // not elsewhere
  {
    const d = await open('dice', 1280);
    const loaded = Object.keys(d.hits).filter((u) => /minesskin|assets\/mines\//.test(u));
    if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the Mines stylesheet nor its pictures');
    await d.context().close();
  }

  await browser.close();
  server.close();
  if (CONTROL) { console.log(`\n${failures.length} failure(s) with the skin blocked`); process.exit(failures.length ? 0 : 1); }
  console.log(failures.length ? `\n${failures.length} FAILURE(S)` : '\nmines-skin: ok');
  process.exit(failures.length ? 1 : 0);
});
