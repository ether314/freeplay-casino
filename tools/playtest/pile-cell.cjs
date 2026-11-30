// The Gem Rush coin piles' win cell at each screen (art lane, round 197, item GN). For each pile class (the gold large, medium and small heaps,
// and the teal star-win medium and small heaps) on the Gem Rush slots, this reads the win cell's width in CSS px and the density, and prints
// the device width each heap is drawn at (38, 30 and 20 percent of the cell, as css/scene.css sets them). The copy each density takes is set
// by the image-set rules; read it from the network log (tools/playtest/route-raster-list.cjs reads the first candidate of an image-set, not
// the one the browser takes). It is a measurement: it prints the widths and exits 0.
//
// Usage: node tools/playtest/pile-cell.cjs                       (the three screens of round 197: 844 by 390 at 3x and 2x, 568 by 320 at 1x)
//        SCREENS=default node tools/playtest/pile-cell.cjs       (the portrait phone at 3x, the desktop at 2x and 1x, as rounds 193 and 194)
//        SCREENS=short2x node tools/playtest/pile-cell.cjs      (the short 2x window, 568 by 320 at 2x: round 199, item GY)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SCREENS = process.env.SCREENS === 'default'
  ? [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 2x', 1280, 800, 2], ['1280 by 800 at 1x', 1280, 800, 1]]
  : process.env.SCREENS === 'short2x'
  ? [['568 by 320 at 2x', 568, 320, 2]]
  : [['844 by 390 at 3x', 844, 390, 3], ['844 by 390 at 2x', 844, 390, 2], ['568 by 320 at 1x', 568, 320, 1]];
const CLASSES = [['gold pile-l', 'pile-l', false], ['gold pile-m', 'pile-m', false], ['gold pile-s', 'pile-s', false], ['teal pile-m', 'pile-m', true], ['teal pile-s', 'pile-s', true]];
const PCT = { 'pile-l': 0.38, 'pile-m': 0.30, 'pile-s': 0.20 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [label, w, h, dpr] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const widths = await page.evaluate(() => {
      const out = {};
      const cab = document.querySelector('.cabinet');
      if (!cab) return null;
      for (const [name, cls, star] of [['gold pile-l', 'pile-l', false], ['gold pile-m', 'pile-m', false], ['gold pile-s', 'pile-s', false], ['teal pile-m', 'pile-m', true], ['teal pile-s', 'pile-s', true]]) {
        cab.classList.remove('pile-l', 'pile-m', 'pile-s', 'star-win');
        cab.classList.add(cls);
        if (star) cab.classList.add('star-win');
        const cell = cab.querySelector('.hud-cell.win');
        out[name] = cell ? +cell.getBoundingClientRect().width.toFixed(1) : null;
      }
      out.dpr = window.devicePixelRatio || 1;
      return out;
    });
    if (!widths) { console.log(`${label}: no cabinet on the slots route`); await page.close(); continue; }
    const pixelRatio = widths.dpr;
    const parts = CLASSES.map(([name, cls]) => {
      const css = widths[name];
      const device = css ? css * pixelRatio * PCT[cls] : 0;
      return `${name} ${css} CSS px, heap ${device.toFixed(1)} device px`;
    });
    console.log(`${label}: ${parts.join('; ')}`);
    await page.close();
  }
  await browser.close();
  server.close();
  process.exit(0);
});
