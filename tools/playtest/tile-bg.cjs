// Raster background pictures on the lobby tiles against their drawn size at 2x (art lane, 2026-11-24). A tile's picture can be a CSS background, which the img
// check (tile-sharp.cjs) does not see. A picture drawn bigger than its file is soft: a ratio of file pixels to device pixels under 0.6 (more than about 1.7x
// upscaled) fails. The Gem Rush velvet on the lobby tile is 0.73 at 390 px and 0.81 at 1280 px (about 1.4x): kept at 512 px on purpose, so the lobby's first
// load does not grow by 92 KB on every phone. The cabinet's velvet was 0.35 before it got its 1024 px copy. SVG backgrounds are vector and are not counted.
//
// Usage: node tools/playtest/tile-bg.cjs [width=390]     (needs Playwright with Chromium). Exit 0 unless a raster background is below 0.6.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const root = process.cwd(); const DPR = 2; const width = +process.argv[2] || 390;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); }); });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: DPR });
  await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const bgs = await page.evaluate(() => {
    const found = new Map();
    for (const t of document.querySelectorAll('a.tile[href^="#/"]')) {
      const art = t.querySelector('.art'); if (!art) continue;
      const boxes = [art, ...art.querySelectorAll('*')].filter((e) => !e.closest('.art-rays'));
      for (const e of boxes) {
        const cs = getComputedStyle(e);
        const m = cs.backgroundImage.match(/url\("?([^")]+)"?\)/);
        if (!m) continue;
        const url = m[1];
        if (!/\.(png|webp|jpe?g)/.test(url)) continue; // vector backgrounds (svg) are not counted
        const r = e.getBoundingClientRect(); if (r.width < 8) continue;
        const key = url;
        const prev = found.get(key) || { url, maxW: 0, maxH: 0, tiles: new Set(), size: cs.backgroundSize };
        prev.maxW = Math.max(prev.maxW, Math.round(r.width)); prev.maxH = Math.max(prev.maxH, Math.round(r.height)); prev.tiles.add(t.getAttribute('href').slice(2)); prev.size = cs.backgroundSize;
        found.set(key, prev);
      }
    }
    return [...found.values()].map((v) => ({ url: v.url, maxW: v.maxW, maxH: v.maxH, size: v.size, tiles: [...v.tiles] }));
  });
  const out = [];
  for (const b of bgs) {
    const real = await page.evaluate((u) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([0, 0]); i.src = u; }), b.url.replace(/^.*?(assets\/)/, '$1').replace(/^/, base));
    const drawnDevice = Math.max(b.maxW, b.maxH) * DPR;
    out.push({ file: b.url.split('/').pop(), natural: Math.max(...real), drawnDevice, ratio: +(Math.max(...real) / drawnDevice).toFixed(2), tiles: b.tiles.length, size: b.size });
  }
  out.sort((a, b) => a.ratio - b.ratio);
  const failing = out.filter((o) => o.ratio < 0.6);
  console.log(`raster background pictures on lobby tiles: ${out.length}`);
  for (const o of out) console.log(`${o.ratio < 0.6 ? 'SOFT' : '    '} ${o.file.padEnd(34)} file ${o.natural} px, drawn ${o.drawnDevice} device px (ratio ${o.ratio}), ${o.tiles} tile(s), size ${o.size}`);
  console.log(`${failing.length} below 0.6 at ${width} px`);
  await browser.close(); server.close();
  process.exitCode = failing.length ? 1 : 0;
});
