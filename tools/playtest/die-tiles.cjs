// The lobby's die tiles (js/lobby.js, the die helper): every die picture at 390 and 1280 px, 3x. Prints the drawn size in device
// px (CSS px times 3, zoom-aware through getBoundingClientRect) and the file's natural size, so a change to assets/dice/die-N.webp
// (its size) can be checked against the boxes it is drawn in. It does not fail: the decision is read from the numbers.
//
// Usage: node tools/playtest/die-tiles.cjs
// Decided 2026-11-30 (art lane, round one hundred and forty-five, RA): 280 tiles, 188 die pictures, drawn 186 to 327 device px at 3x,
// all 384 px files. The largest draws at 1.17 times the file, so a 256 px set would be upscaled on those tiles; no change.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const out = {};
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    let last = -1;
    for (let k = 0; k < 20; k++) {
      await page.waitForTimeout(500);
      const t = await page.evaluate(() => document.querySelectorAll('a.tile').length);
      if (t === last && t > 0) break;
      last = t;
    }
    // scroll the whole lobby once so every lazily drawn tile picture is requested
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(1500);
    const tiles = await page.evaluate(() => document.querySelectorAll('a.tile').length);
    const n = await page.evaluate(() => document.querySelectorAll('img.die').length);
    out[width + '-tiles'] = tiles;
    const rows = [];
    if (!out[width + '-tiles']) out[width + '-tiles'] = 0;
    for (let i = 0; i < n; i++) {
      const info = await page.evaluate((i) => {
        const el = document.querySelectorAll('img.die')[i];
        el.scrollIntoView({ block: 'center' });
        return el;
      }, i);
      await page.waitForTimeout(150);
      const r = await page.evaluate((i) => {
        const el = document.querySelectorAll('img.die')[i];
        const b = el.getBoundingClientRect();
        const tile = el.closest('a.tile');
        return { tile: tile ? tile.getAttribute('href') : null, src: el.getAttribute('src'), natural: el.naturalWidth, cssW: Math.round(b.width * 10) / 10, devicePx: Math.round(b.width * 3) };
      }, i);
      rows.push(r);
    }
    out[width] = rows;
    await ctx.close();
  }
  for (const w of [390, 1280]) {
    const rows = out[w] || [];
    const dev = rows.map((r) => r.devicePx), nat = [...new Set(rows.map((r) => r.natural))], srcs = [...new Set(rows.map((r) => r.src))].sort();
    console.log(`${w} px: tiles ${out[w + '-tiles']}, die pictures ${rows.length}, drawn ${Math.min(...dev)}-${Math.max(...dev)} device px at 3x, natural ${nat.join('/')} px, files ${srcs.join(' ')}`);
  }
  await browser.close(); server.close();
});
