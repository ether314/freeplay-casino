// Lobby tile pictures against their files at 2x (art lane, 2026-11-24): every raster picture the browser chose for a tile (currentSrc) is measured in its real
// pixels against its drawn size in device pixels; a picture drawn bigger than its file is soft. SVG pictures are vector and are not counted.
// The file's size is read from a fresh Image of currentSrc, not from naturalWidth: with a w-descriptor srcset, naturalWidth is divided by the candidate's density
// (288 px file, sizes 130 px, reads as 130), which gave false alarms on the first pass.
//
// Usage: node tools/playtest/tile-sharp.cjs [width=390]     (needs Playwright with Chromium; about ten seconds). Exit 0 when no raster picture is soft.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const root = process.cwd(); const width = +process.argv[2] || 390; const DPR = 2;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); }); });
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: DPR });
  await page.goto(base, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const rows = await page.evaluate(async () => {
    const out = [];
    const seen = new Set();
    for (const t of document.querySelectorAll('a.tile[href^="#/"]')) {
      const id = t.getAttribute('href').slice(2); if (seen.has(id)) continue; seen.add(id);
      for (const img of t.querySelectorAll('.art img')) {
        if (!img.complete || !img.naturalWidth) continue;
        const r = img.getBoundingClientRect(); if (r.width < 8) continue;
        // the image's source size in device pixels, against its drawn size in device pixels
        const drawn = r.width * window.devicePixelRatio;
        // the real pixels of the file the browser chose (currentSrc). naturalWidth is not used: with a w-descriptor srcset it is divided by the candidate's density
        const real = await new Promise((res) => { const probe = new Image(); probe.onload = () => res(probe.naturalWidth); probe.onerror = () => res(0); probe.src = img.currentSrc; });
        const ratio = real / drawn;
        out.push({ id, src: img.currentSrc.split('/').pop(), natural: real, drawn: Math.round(drawn), ratio: +ratio.toFixed(2) });
      }
    }
    return out;
  });
  const soft = rows.filter((r) => r.ratio < 1);
  const byFile = {};
  for (const r of rows) byFile[r.src] = (byFile[r.src] || 0) + 1;
  console.log(`pictures on the lobby tiles: ${rows.length}; drawn bigger than their file at ${DPR}x: ${soft.length}`);
  const rasterSoft = soft.filter((s) => !s.src.endsWith(".svg"));
  console.log(`raster pictures drawn bigger than their file at ${DPR}x: ${rasterSoft.length}`);
  for (const s of soft.slice(0, 25)) console.log(`  SOFT ${s.id.padEnd(20)} ${s.src.padEnd(28)} file ${s.natural} px, drawn ${s.drawn} px (ratio ${s.ratio})`);
  const worst = rows.slice().sort((a, b) => a.ratio - b.ratio).slice(0, 5);
  console.log('lowest ratios: ' + worst.map((w) => `${w.id}/${w.src}=${w.ratio}`).join(', '));
  await browser.close(); server.close();
  process.exitCode = soft.some((s) => !s.src.endsWith('.svg')) ? 1 : 0;
});
