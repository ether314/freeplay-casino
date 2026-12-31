// Lists the images that fail to load on each route at 320 and 390 px, 2x (art lane, 2026-12-03). The reel's 96 px copy of
// `seven-gem` was missing, and the 320 px phone showed broken images with "Lucky 7" alt text until it was added.
// Usage: node tools/playtest/broken-images.cjs [--dpr=N] [--width=N] [route ...]   (default: slots slotsboost gemhd gem3d, at 2x, at 320 and 390 px; --width=N tests one width). Exit 1 on any broken image.
// It serves the repo on a local port, so run it from the repo root.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  const dprArg = process.argv.find(a => a.startsWith('--dpr='));
  const dpr = dprArg ? Number(dprArg.slice(6)) : 2;
  const named = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const routes = named.length ? named : ['slots', 'slotsboost', 'gemhd', 'gem3d'];
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  let bad = 0;
  const widthArg = process.argv.find(a => a.startsWith("--width="));
  for (const width of widthArg ? [Number(widthArg.slice(8))] : [320, 390]) {
    for (const route of routes) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: dpr });
      await page.goto(`${base}#/${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src));
      if (broken.length) { bad += broken.length; console.log(`${route} at ${width} (${dpr}x): ${broken.length} broken: ${[...new Set(broken)].join(', ')}`); }
      else console.log(`${route} at ${width} (${dpr}x): no broken images`);
      await page.close();
    }
  }
  await browser.close();
  server.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
