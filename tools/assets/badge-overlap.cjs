// Lobby tiles whose picture has a shape under the tile's BOOSTED badge (art lane, queue 80; partial overlap, queue 81 b).
// Usage: node tools/assets/badge-overlap.cjs [--width 390]
// For every lobby tile with a BOOSTED badge, each SVG shape in the tile's picture is measured;
// a shape that overlaps the badge's box is listed. Exit 0 when none overlaps, 1 when any does.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const width = process.argv.includes('--width') ? Number(process.argv[process.argv.indexOf('--width') + 1]) : 390;
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});

(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width, height: 844 } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.waitForSelector('a.tile', { timeout: 15000 });
  const h = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) { await pg.evaluate((yy) => window.scrollTo(0, yy), y); await pg.waitForTimeout(80); }
  await pg.evaluate(() => window.scrollTo(0, 0));
  const found = await pg.evaluate(() => {
    const out = [];
    for (const tile of document.querySelectorAll('a.tile')) {
      const badge = [...tile.querySelectorAll('*')].find((e) => e.childElementCount === 0 && /^boosted$/i.test(e.textContent.trim()));
      if (!badge) continue;
      const br = badge.getBoundingClientRect();
      const name = (tile.querySelector('h3, .tile-name, .tile-title') || tile).textContent.trim().slice(0, 40);
      const hits = [];
      const svg = tile.querySelector('svg');
      const sw = svg ? svg.getBoundingClientRect().width : 0;
      for (const s of tile.querySelectorAll('svg text, svg rect, svg circle, svg line, svg path, svg polyline, svg ellipse')) {
        const r = s.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        // a background panel covers most of the picture; it is not a picture shape under the badge
        if (sw && r.width > sw * 0.8 && r.height > sw * 0.4) continue;
        // only real overlap counts: at least 16 px² of the badge's box, so a line that grazes the edge does not
        const ow = Math.min(r.right, br.right) - Math.max(r.left, br.left);
        const oh = Math.min(r.bottom, br.bottom) - Math.max(r.top, br.top);
        // a shape counts when its own centre sits under the badge, so a long line or arc that only passes the corner does not
        const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        const centreIn = cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom;
        // a partial overlap also counts: the shape covers more than half the badge's width or height (queue 81 b)
        const partial = ow > 0 && oh > 0 && (ow > br.width / 2 || oh > br.height / 2);
        if ((ow * oh >= 16 && centreIn) || partial) {
          hits.push(`${s.tagName.toLowerCase()}${s.textContent && s.tagName.toLowerCase() === 'text' ? ' "' + s.textContent.trim() + '"' : ''}`);
        }
      }
      if (hits.length) out.push({ name, href: tile.getAttribute('href'), hits: hits.slice(0, 3) });
    }
    return out;
  });
  await b.close();
  srv.close();
  if (!found.length) console.log(`badge overlap: none at ${width} px`);
  for (const f of found) console.log(`OVERLAP  ${f.href}  ${f.name}  ${f.hits.join(', ')}`);
  process.exitCode = found.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 2; });
