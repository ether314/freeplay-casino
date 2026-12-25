// The numbers and puzzles family's rendered tile (css/families.css: the rule on Stack Sort's tiles in rows that are not sorted yet;
// assets/family/tile-numbers.webp). Serves the repo on a free port under the hosted headers and, on Stack Sort at 320, 390 and 1280 px,
// after one dealt round, checks:
//   - every non-empty tile in a row that is not sorted has the family's tile picture as its background;
//   - every non-empty tile in a sorted row keeps its own background (the green), with no picture;
//   - with the family taken off the screen, no tile shows the picture;
//   - the tile picture is served as WebP.
// It also checks Mirror Run, Chain Reaction, Subset Sum and Tangle at the same widths: each shown tile carries the picture as a
// translucent layer (::before) that takes no clicks, and keeps its own computed background (the colour codes, the lit and win gold) with the family on or off. The rendered tint is not measured here.
// The check fails if no tile is found: a route that renders no tile proves nothing. Usage: node tools/playtest/family-tiles.cjs
// (needs Playwright with Chromium).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const ROUTE = 'stacksort';
const WIDTHS = [320, 390, 1280];
const PIC = 'tile-numbers.webp';

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>reset</title>'); } // a bare page to reset the play wallet from
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: each shown, non-empty Stack Sort tile with its row's state and its computed background.
function tiles() {
  const out = [];
  for (const el of document.querySelectorAll('[data-family] [data-isle]:not([data-band]) .ss-tile:not(.empty)')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    out.push({ sorted: !!el.closest('.ss-row.sorted'), bg: getComputedStyle(el).backgroundImage, w: Math.round(r.width), h: Math.round(r.height) });
  }
  return out;
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let found = 0;
  let plain = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    let errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    const pic = await page.request.get(`${base}assets/family/${PIC}`);
    if (!pic.ok()) fail('assets/family/tile-numbers.webp is missing');
    else if (!(pic.headers()['content-type'] || '').includes('image/webp')) fail('assets/family/tile-numbers.webp is not served as image/webp');

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      try {
        // the tiles fill when a round is dealt: reset the play wallet from a bare page (a reload of the game would save over the reset), open the route and deal once
        await page.goto(`${base}reset-wallet`, { waitUntil: 'load' });
        await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
        await page.goto(`${base}#/${ROUTE}`, { waitUntil: 'load' });
        await page.waitForSelector('main.view[data-family]', { timeout: 15000 });
        await page.waitForTimeout(400);
        const deal = page.getByRole('button', { name: 'Deal', exact: true });
        if (await deal.count()) {
          await deal.first().click();
          await page.waitForTimeout(3000);
        }
        const list = await page.evaluate(tiles);
        for (const t of list) {
          found++;
          const pictured = t.bg.includes(PIC);
          if (t.sorted && pictured) fail(`${ROUTE} at ${width}px: a tile in a sorted row shows the numbers picture`);
          if (!t.sorted && !pictured) fail(`${ROUTE} at ${width}px: a tile in an unsorted row (${t.w} by ${t.h}) has background ${t.bg.slice(0, 80)}, not the numbers tile`);
          if (!t.sorted) plain++;
        }
        // with the family taken off the screen, no tile shows the picture
        if (list.length) {
          const off = await page.evaluate(() => {
            const v = document.querySelector('main.view');
            const saved = v.dataset.family;
            delete v.dataset.family;
            const bgs = [...document.querySelectorAll('[data-isle]:not([data-band]) .ss-tile:not(.empty)')].map((el) => getComputedStyle(el).backgroundImage);
            v.dataset.family = saved;
            return bgs;
          });
          if (off.some((bg) => bg.includes(PIC))) fail(`${ROUTE} at ${width}px: the numbers tile shows with the family off`);
        }
        for (const m of errors.slice(0, 2)) fail(`${ROUTE} at ${width}px: ${m}`);
      } catch (e) { fail(`${ROUTE} at ${width}px: ${String(e.message || e).split('\n')[0]}`); }
      errors = [];
    }
    // Mirror Run, Chain Reaction, Subset Sum and Tangle (css/families.css, the rule with ::before): every shown tile carries the picture as a
    // translucent layer under its text, that layer is not clickable, and the tile keeps its own background (colour code, lit or win gold)
    // with the family on or off. Lit (Mirror Run, Chain Reaction) and win (Tangle, a done board) states are set in the page and checked too.
    const GAMES = [
      { route: 'mirrorrun', tile: '.mr-tile', lit: true },
      { route: 'chainreact', tile: '.crx-tile', lit: true },
      { route: 'subsetsum', tile: '.sb-tile' },
      { route: 'tangle', tile: '.tg-tile', win: true },
    ];
    // page side: each shown, non-empty tile of a game under the numbers family, with its background and its picture layer
    function gameTiles(tile) {
      return [...document.querySelectorAll(`main.view[data-family] [data-isle]:not([data-band]) ${tile}:not(.empty)`)].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && r.height;
      }).map((el) => {
        const cs = getComputedStyle(el);
        const pv = getComputedStyle(el, '::before');
        return { bgColor: cs.backgroundColor, bgImage: cs.backgroundImage, lit: el.classList.contains('lit'), before: pv.backgroundImage, content: pv.content, opacity: pv.opacity, pointer: pv.pointerEvents, z: pv.zIndex };
      });
    }
    // page side: the tiles' computed backgrounds with the family on, then with it taken off the main view; count the differences
    function familyOffDiff(tile) {
      const v = document.querySelector('main.view');
      const sel = `[data-isle]:not([data-band]) ${tile}:not(.empty)`;
      const read = () => [...document.querySelectorAll(sel)].map((el) => { const cs = getComputedStyle(el); return cs.backgroundColor + '|' + cs.backgroundImage; });
      const saved = v.dataset.family;
      const on = read();
      delete v.dataset.family;
      const off = read();
      v.dataset.family = saved;
      return { count: on.length, diff: on.filter((x, i) => x !== off[i]).length + Math.abs(on.length - off.length) };
    }
    const layerProblem = (t) => {
      if (!t.before.includes(PIC)) return `its layer shows ${t.before.slice(0, 60)}, not the numbers tile`;
      if (t.content === 'none') return 'its layer has no content';
      if (!(parseFloat(t.opacity) > 0 && parseFloat(t.opacity) < 1)) return `its layer opacity is ${t.opacity}`;
      if (t.pointer !== 'none') return `its layer takes pointer events (${t.pointer})`;
      if (t.z !== '-1') return `its layer z-index is ${t.z}, not -1`;
      return null;
    };
    let gameFound = 0;
    for (const g of GAMES) {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 844 });
        errors = [];
        try {
          await page.goto(`${base}reset-wallet`, { waitUntil: 'load' });
          await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
          await page.goto(`${base}#/${g.route}`, { waitUntil: 'load' });
          await page.waitForSelector('main.view[data-family]', { timeout: 15000 });
          await page.waitForTimeout(400);
          const deal = page.getByRole('button', { name: 'Deal', exact: true });
          if (await deal.count()) await deal.first().click();
          await page.waitForFunction((t) => document.querySelectorAll(`main.view[data-family] [data-isle]:not([data-band]) ${t}:not(.empty)`).length > 0, g.tile, { timeout: 12000 });
          await page.waitForTimeout(1500);
          const base0 = await page.evaluate(gameTiles, g.tile);
          if (!base0.length) fail(`${g.route} at ${width}px: no tile found: the check proved nothing`);
          for (const t of base0) { gameFound++; const p = layerProblem(t); if (p) fail(`${g.route} at ${width}px: ${p}`); }
          const off0 = await page.evaluate(familyOffDiff, g.tile);
          if (off0.diff) fail(`${g.route} at ${width}px: ${off0.diff} tile background(s) change with the family off`);
          if (g.lit) {
            await page.evaluate((t) => document.querySelector(`main.view[data-family] [data-isle]:not([data-band]) ${t}:not(.empty)`).classList.add('lit'), g.tile);
            const lit = await page.evaluate(gameTiles, g.tile);
            if (!lit[0] || !lit[0].lit) fail(`${g.route} at ${width}px: the lit tile did not take the lit state`);
            else {
              if (lit[0].bgColor !== 'rgb(242, 199, 92)') fail(`${g.route} at ${width}px: the lit tile is ${lit[0].bgColor}, not the win gold`);
              const p = layerProblem(lit[0]); if (p) fail(`${g.route} at ${width}px (lit): ${p}`);
            }
            const offLit = await page.evaluate(familyOffDiff, g.tile);
            if (offLit.diff) fail(`${g.route} at ${width}px (lit): ${offLit.diff} tile background(s) change with the family off`);
          }
          if (g.win) {
            await page.evaluate(() => { const b = document.querySelector('.tg-board'); if (b) { b.classList.add('done'); b.dataset.inv = '0'; } });
            const win = await page.evaluate(gameTiles, g.tile);
            if (!win.length) fail(`${g.route} at ${width}px (win): no tile found after the win state: the check proved nothing`);
            for (const t of win) {
              gameFound++;
              if (!t.bgImage.includes('rgb(255, 233, 168)') || !t.bgImage.includes('rgb(242, 199, 92)')) fail(`${g.route} at ${width}px (win): a tile background is ${t.bgImage.slice(0, 80)}, not the win gold`);
              const p = layerProblem(t); if (p) fail(`${g.route} at ${width}px (win): ${p}`);
            }
            const offWin = await page.evaluate(familyOffDiff, g.tile);
            if (offWin.diff) fail(`${g.route} at ${width}px (win): ${offWin.diff} tile background(s) change with the family off`);
          }
          for (const m of errors.slice(0, 2)) fail(`${g.route} at ${width}px: ${m}`);
        } catch (e) { fail(`${g.route} at ${width}px: ${String(e.message || e).split('\n')[0]}`); }
      }
    }
    if (!gameFound) fail(`no game tile found on ${GAMES.map((g) => g.route).join(', ')}: the check proved nothing`);
    console.log(`family tiles (games): ${gameFound} tile(s) checked on ${GAMES.map((g) => g.route).join(', ')} at ${WIDTHS.join(', ')} px`);
    if (!found) fail(`no Stack Sort tile found: the check proved nothing`);
    if (found && !plain) fail(`every Stack Sort tile was sorted: the picture was never checked`);
    console.log(`family tiles: ${found} tile(s) checked on ${ROUTE} at ${WIDTHS.join(', ')} px, ${plain} unsorted`);
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  }
  await browser.close();
  server.close();
  for (const p of problems) console.log('FAIL  ' + p);
  console.log(problems.length ? `family tiles check: ${problems.length} problem(s)` : 'family tiles check passed');
  process.exit(problems.length ? 1 : 0);
});
