// The Lucky Wheel's face labels, measured on screen (art lane, queue 427 item 5, from the UI lane's note). For each face width (default
// 160, 200 and 240 px) the face's CSS width is set in a headless browser, and every label's font size is read in device px: its font-size
// in the face's 200 unit viewBox times the face's width over 200. A face narrower than 200 px sets its labels to at least 9 px; a face of
// 200 px or wider keeps the sizes the face had before the fit (13 wide, 10.5 medium, 9 thin, in units). Exits 1 on a label under 9 px at a
// width under 200, or on a size that changed at 200 px or wider.
//
// Usage: node tools/playtest/wheel-labels.cjs              (widths 160,200,240; WIDTHS=160,560 to change them)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const widths = (process.env.WIDTHS || '160,200,240').split(',').map(Number);
const MIN_PX = 9;
// the sizes the face is built with, in units, before any fit: wide slices 13, medium 10.5, thin 9
const BASE_UNITS = [13, 10.5, 9];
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
  let failed = false;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(base + '#/wheel', { waitUntil: 'load' });
    await page.waitForSelector('.wheel-svg text', { timeout: 20000 });
    for (const w of widths) {
      await page.evaluate((px) => {
        const svg = document.querySelector('.wheel-svg');
        svg.style.width = px + 'px';
        svg.style.height = px + 'px';
        return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }, w);
      const read = await page.evaluate(() => {
        const svg = document.querySelector('.wheel-svg');
        return {
          width: parseFloat(getComputedStyle(svg).width),
          labels: [...svg.querySelectorAll('text')].map((t) => ({ text: t.textContent, units: parseFloat(t.getAttribute('font-size')) })),
        };
      });
      const scale = read.width / 200;
      const minPx = Math.min(...read.labels.map((l) => l.units * scale));
      const detail = read.labels.map((l) => `${l.text} ${(l.units * scale).toFixed(1)}px`).join(', ');
      const changed = read.labels.filter((l) => !BASE_UNITS.some((b) => Math.abs(b - l.units) < 1e-6));
      console.log(`face ${read.width}px: smallest label ${minPx.toFixed(1)}px (${detail})`);
      if (read.width < 200 && minPx < MIN_PX - 1e-6) { console.log(`  FAIL: a label draws under ${MIN_PX}px at ${read.width}px`); failed = true; }
      if (read.width >= 200 && changed.length) { console.log(`  FAIL: a label changed size at ${read.width}px`); failed = true; }
    }
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(failed ? 1 : 0);
});
