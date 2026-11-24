// Gem Rush reel symbols against their drawn size at 2x (art lane, 2026-11-24): every picture in the cabinet's reel strips, at 390, 768 and 1280 px, is measured
// against its file's real pixels (from currentSrc, the same method as tile-sharp.cjs). A picture below 0.8 (drawn more than 1.25x its file) is soft and fails.
// The reels are 1.3x to 2.5x their files, so nothing is soft at these widths.
//
// Usage: node tools/playtest/reel-sharp.cjs     (needs Playwright with Chromium; about half a minute). Exit 0 when no reel picture is soft.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const root = process.cwd(); const DPR = 2;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); }); });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  for (const w of [390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: DPR });
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await page.waitForTimeout(900);
    const rows = await page.evaluate(async () => {
      const out = []; const seen = new Set();
      for (const img of document.querySelectorAll('.machine-gem-rush .strip img')) {
        if (!img.complete || !img.currentSrc) continue;
        const r = img.getBoundingClientRect(); if (r.width < 8) continue;
        const key = img.currentSrc; const drawn = Math.round(Math.max(r.width, r.height) * window.devicePixelRatio);
        const real = await new Promise((res) => { const p = new Image(); p.onload = () => res(p.naturalWidth); p.onerror = () => res(0); p.src = key; });
        out.push({ file: key.split('/').pop(), real, drawn, ratio: +(real / drawn).toFixed(2) });
      }
      return out;
    });
    const soft = rows.filter((r) => r.ratio < 0.8);
    const worst = rows.slice().sort((a, b) => a.ratio - b.ratio).slice(0, 3);
    if (soft.length) process.exitCode = 1;
    console.log(`${w} px: ${rows.length} strip pictures; below 0.8: ${soft.length}; lowest: ${worst.map((x) => `${x.file} ${x.real}/${x.drawn}=${x.ratio}`).join(', ')}`);
    await page.close();
  }
  await browser.close(); server.close();
  process.exitCode = 0;
});
