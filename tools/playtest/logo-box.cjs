// The Gem Rush logo's drawn width and the copy each screen fetches (art lane, round 199, item GX). `.machine-gem-rush .logo` is 5.6 em wide and
// no wider than its stage (css/scene.css), so its drawn width follows the window. At each screen this reads the logo's box in device px and the
// logo file the browser fetched, from the network log (the logo's image-set is read by the browser, not by a computed style). The copy's
// pixel width is in the output so tools/assets/logo-copies.py can measure it at that width against the render (logo-gem-rush.png).
// It is a measurement: it prints the widths and exits 0.
//
// Usage: node tools/playtest/logo-box.cjs     (headless, about a minute; the screens are the ones round 199 needs; SCREENS=portrait is the old pair, and SCREENS=one the five 1x screens)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SCREENS = process.env.SCREENS === 'one'
  ? [['390 by 844 at 1x', 390, 844, 1], ['844 by 390 at 1x', 844, 390, 1], ['768 by 1024 at 1x', 768, 1024, 1], ['1280 by 800 at 1x', 1280, 800, 1], ['1920 by 1080 at 1x', 1920, 1080, 1]]
  : process.env.SCREENS === 'portrait'
  ? [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 2x', 1280, 800, 2], ['1280 by 800 at 1x', 1280, 800, 1]]
  : [['568 by 320 at 1x', 568, 320, 1], ['568 by 320 at 2x', 568, 320, 2], ['844 by 390 at 3x', 844, 390, 3]];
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
    const files = [];
    page.on('request', (r) => { if (/logo-gem-rush[^/]*\.webp$/.test(r.url())) files.push(r.url().split('/').pop()); });
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const box = await page.evaluate(() => {
      const el = document.querySelector('.machine-gem-rush .logo');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { device: +(r.width * (window.devicePixelRatio || 1)).toFixed(1), css: +r.width.toFixed(1) };
    });
    console.log(`${label}: logo ${box ? `${box.css} CSS px, ${box.device} device px` : 'not shown'}, fetched ${[...new Set(files)].join(', ') || 'none'}`);
    await page.close();
  }
  await browser.close();
  server.close();
  process.exit(0);
});
