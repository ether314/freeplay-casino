// Checks the lobby tile art: every tile's picture frame (.tile-frame) sits inside its tile with at least --min px of tile
// above, below, left and right of it. The default --min 0 proves the frame sits inside the tile and is not clipped by
// it; the tile's own border is 3 px, so a frame at 3 px is the normal rest position. The lobby is not one of the game routes that picture-gap
// measures, so this covers the tile art on its own.
//
//   node tools/ui/tile-art.cjs                 390 and 1280 px (the default)
//   node tools/ui/tile-art.cjs --widths 320,390 --min 2   each frame at least 2 px inside its tile on every side
//
// Exit 0: every picture frame inside its tile with the gap. Exit 1: a frame too close to a tile edge, or a tile with no frame.

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : dflt; };
const min = Number(arg('--min', '0'));
const widths = arg('--widths', '390,1280').split(',').map(Number);
const heights = { 320: 568, 390: 844, 768: 1024, 1024: 768, 1280: 800 };

const srv = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    const type = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream';
    r.writeHead(200, { 'Content-Type': type });
    r.end(d);
  });
});

(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  let faults = 0, tiles = 0;
  for (const w of widths) {
    const page = await browser.newPage({ viewport: { width: w, height: heights[w] || 844 } });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('.tile .tile-frame', { state: 'attached', timeout: 15000 });
    const rows = await page.evaluate(() => [...document.querySelectorAll('.tile')].map((t, i) => {
      const a = t.querySelector('.tile-frame');
      if (!a) return { i, name: t.getAttribute('href') || String(i), none: true };
      const tr = t.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      return { i, name: t.getAttribute('href') || String(i), above: ar.top - tr.top, below: tr.bottom - ar.bottom, left: ar.left - tr.left, right: tr.right - ar.right };
    }));
    for (const r of rows) {
      tiles++;
      if (r.none) { faults++; console.log(`${w}px  no frame  ${r.name}`); continue; }
      const low = [r.above, r.below, r.left, r.right].filter((v) => v < min);
      if (low.length) { faults++; console.log(`${w}px  ${r.name}: frame ${Math.min(...low).toFixed(0)} px from a tile edge (need ${min})`); }
    }
    await page.close();
  }
  await browser.close();
  srv.close();
  console.log(`TILE ART: ${tiles} tile(s) at ${widths.join(', ')} px, every frame at least ${min} px inside its tile: ${faults} fault(s)`);
  process.exit(faults ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
