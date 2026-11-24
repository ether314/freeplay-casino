// Lobby badges over pictures (art lane, 2026-11-24): the NEW, BOOSTED, POPULAR and FREE PLAY pill sits at each tile's top-left corner, over the picture. This
// measures each tile's drawn pictures (an image's alpha, a die, a card, an SVG's box) under the badge, and fails a tile whose overlap is more than 150 px2 (about
// 12 by 12 px). The three-card Boost tiles' top-left card corner is under the pill by up to 84 px2 at 1280 px, and that corner has no rank or suit (they are
// centred), so the limit is set above it. Run from the repo root.
//
// Usage: node tools/playtest/badge-overlap.cjs [width=390]     (needs Playwright with Chromium; about a minute)
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const width = +process.argv[2] || 390; const LIMIT = 150; const root = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); }); });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('a.tile[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)))]);
  const hits = [];
  for (const id of ids) {
    const r = await page.evaluate(async (id) => {
      const tile = document.querySelector(`a.tile[href="#/${id}"]`); if (!tile) return null;
      tile.scrollIntoView({ block: 'center' });
      await new Promise((res) => setTimeout(res, 30));
      const badge = tile.querySelector('.badge'); if (!badge) return { id, none: true };
      const b = badge.getBoundingClientRect();
      const art = tile.querySelector('.art'); const ar = art.getBoundingClientRect();
      const drawnBox = (e) => {
        const box = e.getBoundingClientRect();
        if (e.tagName.toUpperCase() !== 'IMG' || !e.complete || !e.naturalWidth) return box;
        const c = document.createElement('canvas'); c.width = e.naturalWidth; c.height = e.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        try { g.drawImage(e, 0, 0); } catch (err) { return box; }
        const px = g.getImageData(0, 0, c.width, c.height).data;
        let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return box;
        const sx = box.width / c.width, sy = box.height / c.height;
        return { left: box.left + x0 * sx, right: box.left + (x1 + 1) * sx, top: box.top + y0 * sy, bottom: box.top + (y1 + 1) * sy };
      };
      const parts = [...art.querySelectorAll('img, .die, .mini-card, .streak5 img, svg')].filter((e) => !e.closest('.art-rays'));
      let worst = 0; let who = '';
      for (const e of parts) {
        const d = drawnBox(e);
        const ix = Math.min(d.right, b.right) - Math.max(d.left, b.left), iy = Math.min(d.bottom, b.bottom) - Math.max(d.top, b.top);
        if (ix > 0 && iy > 0) { const area = ix * iy; if (area > worst) { worst = area; who = e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ').slice(0, 2).join('.'); } }
      }
      return { id, badge: badge.textContent.trim(), overlapPx2: Math.round(worst), who };
    }, id);
    if (r && r.overlapPx2 > LIMIT) hits.push(r);
  }
  for (const h of hits) console.log(`OVER ${h.id.padEnd(20)} badge "${h.badge}" under ${h.who}, ${h.overlapPx2} px2`);
  console.log(`${hits.length} tile(s) with more than ${LIMIT} px2 of picture under the badge at ${width} px, of ${ids.length}`);
  await browser.close(); server.close();
  process.exitCode = hits.length ? 1 : 0;
});
