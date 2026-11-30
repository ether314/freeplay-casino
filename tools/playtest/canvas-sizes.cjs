// Canvas backing stores against their drawn size: for each route, every visible <canvas> with its backing width (the pixels it draws
// into) against its drawn width in device pixels (the CSS width times the density). A canvas is flagged when its backing store is over
// 1.5 times what the screen can show (the drawn device size), since the extra pixels cost fill and memory and show nothing. A canvas
// under 0.9 times is reported too (it is drawn larger than it was drawn into, so it is soft). Exits 1 on any flagged canvas.
//
// Usage: [WIDTH=390 HEIGHT=844 DPR=3] node tools/playtest/canvas-sizes.cjs [route ...]     (default: the lobby)
// Route ids are the hash routes (#/wheel); "lobby" is the front page. A canvas that only exists after a roll or a win is not seen.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['lobby'];
const width = Number(process.env.WIDTH || 390);
const height = Number(process.env.HEIGHT || 844);
const dpr = Number(process.env.DPR || 3);
const LIMIT = 1.5;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let flagged = 0;
  for (const id of routes) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    await page.goto(id === 'lobby' ? base : `${base}#/${id}`, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const rows = await page.evaluate(() => {
      const out = [];
      for (const c of document.querySelectorAll('canvas')) {
        const b = c.getBoundingClientRect();
        const cs = getComputedStyle(c);
        if (b.width < 2 || b.height < 2 || cs.visibility === 'hidden' || cs.display === 'none') continue;
        const dpr = window.devicePixelRatio || 1;
        // the drawn device size: the box's CSS width, times the density (a CSS zoom on an ancestor is already in the box)
        const drawn = b.width * dpr;
        const ratio = c.width / drawn;
        const id = c.id ? '#' + c.id : (c.className && typeof c.className === 'string' ? '.' + c.className.split(' ')[0] : c.tagName.toLowerCase());
        out.push({ id, backing: `${c.width}x${c.height}`, drawn: Math.round(drawn), ratio: +ratio.toFixed(2) });
      }
      return out;
    });
    const over = rows.filter((r) => r.ratio > LIMIT);
    const soft = rows.filter((r) => r.ratio < 0.9);
    flagged += over.length;
    console.log(`${id} at ${width} px, ${dpr}x: ${rows.length} canvas(es), ${over.length} over ${LIMIT} times the drawn size, ${soft.length} under 0.9 (soft)`);
    for (const r of over) console.log(`  OVER ${r.ratio}x  backing ${r.backing}, drawn ${r.drawn} device px  ${r.id}`);
    // SHOW=all lists every canvas (the under-0.9 ones are soft: a background drawn at a lower resolution on purpose, or a game's own canvas)
    if (process.env.SHOW === 'all') for (const r of rows) console.log(`  ${r.ratio}x  backing ${r.backing}, drawn ${r.drawn} device px  ${r.id}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(flagged ? 1 : 0);
});
