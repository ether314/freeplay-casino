// Prints the drawn symbol boxes (width and height, CSS px) of one lobby tile at 390 px (art lane, queue 118 a).
// Usage: TILE="Wild crowns" node tools/assets/tile-boxes.cjs   (SEL=".mini-card, img.sym" to choose the elements; default img.sym)
// Each element prints its bounding box (w, h) and its unrotated layout size (layout_w, layout_h; queue 128 a), so a rotated card reads 74x106.
// TILE is a text that appears on the wanted tile (its blurb or name); the first matching tile is measured.
// Uses Playwright's hasText locator, the same lookup the capture scripts use (it found tiles that a textContent probe did not).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const want = process.env.TILE;
if (!want) { console.error('set TILE="<text on the tile>"'); process.exit(2); }
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});

(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ ...chromiumOptions({ headlessShell: true }) });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.waitForSelector('.tile', { timeout: 15000 });
  const h = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) { await pg.evaluate((yy) => window.scrollTo(0, yy), y); await pg.waitForTimeout(80); }
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.waitForTimeout(300);
  const loc = pg.locator('.tile', { hasText: want }).first();
  if (!(await loc.count())) { console.error(`no tile has the text "${want}"`); process.exitCode = 1; }
  else {
    const sel = process.env.SEL || 'img.sym';
    const boxes = await loc.evaluate((tile, sel) => [...tile.querySelectorAll(sel)].map((i) => {
      const r = i.getBoundingClientRect();
      // w/h are the bounding box (a rotated card reads larger); layout_w/layout_h are the unrotated size (offset*, ignores transforms).
      return { tag: i.className.baseVal !== undefined ? i.className.baseVal : i.className, src: i.getAttribute('src'), w: Math.round(r.width), h: Math.round(r.height), layout_w: i.offsetWidth ?? null, layout_h: i.offsetHeight ?? null };
    }), sel);
    console.log(JSON.stringify(boxes, null, 1));
  }
  await b.close();
  srv.close();
})().catch((e) => { console.error(e); process.exitCode = 2; });
