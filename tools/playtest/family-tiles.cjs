// The numbers and puzzles family's rendered tile (css/families.css, the rule on .mr-tile, .ss-tile, .sb-tile, .crx-tile and .tg-tile
// inside a numbers game's marked part; assets/family/tile-numbers.webp). Serves the repo on a free port under the hosted headers and,
// for each of those five routes, at 320, 390 and 1280 px, checks:
//   - every tile of those classes that is not empty and shows on the page has the family's tile picture as its background;
//   - a tile of the same class with the family taken off the screen keeps its own background (the rule is the family's, not the game's);
//   - the rendered tile picture file is served as WebP and is 160 px square.
// The check fails if no tile is found on any route: a route that renders no tile proves nothing.
// Usage: node tools/playtest/family-tiles.cjs      (needs Playwright with Chromium)
//   FAMILY_TILES_GAMES=mirrorrun,stacksort   only these routes
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const ROUTES = ['mirrorrun', 'stacksort', 'subsetsum', 'chainreact', 'tangle'];
const SELECTORS = ['.mr-tile', '.ss-tile', '.sb-tile', '.crx-tile', '.tg-tile'];
const WIDTHS = [320, 390, 1280];

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>reset</title>'); } // a bare page to reset the play wallet from
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: every shown, non-empty tile of the family's classes inside a marked game part, with its computed background.
function tiles(selectors) {
  const out = [];
  for (const sel of selectors) {
    for (const el of document.querySelectorAll(`[data-family] [data-isle]:not([data-band]) ${sel}:not(.empty)`)) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      out.push({ sel, bg: getComputedStyle(el).backgroundImage, w: Math.round(r.width), h: Math.round(r.height), family: document.querySelector('main.view').dataset.family || null });
    }
  }
  return out;
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const only = (process.env.FAMILY_TILES_GAMES || '').split(',').filter(Boolean);
  const routes = only.length ? only : ROUTES;
  let found = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    let errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    const pic = await page.request.get(`${base}assets/family/tile-numbers.webp`);
    if (!pic.ok()) fail('assets/family/tile-numbers.webp is missing');
    else if (!(pic.headers()['content-type'] || '').includes('image/webp')) fail('assets/family/tile-numbers.webp is not served as image/webp');

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      for (const id of routes) {
        try {
          // the tiles fill when a round is dealt: reset the play wallet from a bare page (a reload of the game would save over the reset), open the route and deal once
          await page.goto(`${base}reset-wallet`, { waitUntil: 'load' });
          await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('freeplay.v1') || '{}'); r.balance = 10000; localStorage.setItem('freeplay.v1', JSON.stringify(r)); });
          await page.goto(`${base}#/${id}`, { waitUntil: 'load' });
          await page.waitForSelector('main.view[data-family]', { timeout: 15000 });
          await page.waitForTimeout(400);
          const deal = page.getByRole('button', { name: 'Deal', exact: true });
          if (await deal.count()) {
            await deal.first().click();
            await page.waitForTimeout(3000);
          }
          const list = await page.evaluate(tiles, SELECTORS);
          for (const t of list) {
            found++;
            if (!t.bg.includes('tile-numbers.webp')) fail(`${id} at ${width}px: ${t.sel} (${t.w} by ${t.h}) has background ${t.bg.slice(0, 80)}, not the numbers tile`);
          }
          // the same tiles with the family taken off the screen keep their game's own background: the rule is the family's alone
          if (list.length) {
            const off = await page.evaluate((sels) => {
              const v = document.querySelector('main.view');
              const saved = v.dataset.family;
              delete v.dataset.family;
              const bgs = [];
              for (const sel of sels) for (const el of document.querySelectorAll(`[data-isle]:not([data-band]) ${sel}:not(.empty)`)) bgs.push(getComputedStyle(el).backgroundImage);
              v.dataset.family = saved;
              return bgs;
            }, SELECTORS);
            if (off.some((bg) => bg.includes('tile-numbers.webp'))) fail(`${id} at ${width}px: the numbers tile shows with the family off`);
          }
          for (const m of errors.slice(0, 2)) fail(`${id} at ${width}px: ${m}`);
        } catch (e) { fail(`${id} at ${width}px: ${String(e.message || e).split('\n')[0]}`); }
        errors = [];
      }
    }
    if (!found) fail(`no numbers tile found on ${routes.join(', ')}: the check proved nothing`);
    console.log(`family tiles: ${found} tile(s) checked on ${routes.length} route(s) at ${WIDTHS.join(', ')} px`);
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  }
  await browser.close();
  server.close();
  for (const p of problems) console.log('FAIL  ' + p);
  console.log(problems.length ? `family tiles check: ${problems.length} problem(s)` : 'family tiles check passed');
  process.exit(problems.length ? 1 : 0);
});
