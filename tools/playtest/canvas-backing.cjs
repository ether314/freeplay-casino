// The canvases of the play screens that draw no DOM picture (art lane, round 192, item EO): Blackjack, Crash, Marbles and the Lucky Wheel
// (and any other ROUTES entry). For each canvas on a route at 390 by 844 at 3x and 1280 by 800 at 1x, this reads its backing store (the
// bitmap's width in pixels) and the device width it is drawn at (its box times the device pixel ratio). A canvas whose bitmap is under 0.9 times
// its drawn width is soft (it is upscaled); over 1.5 times is over-sized (bytes and fill work, not sharpness). A WebGL canvas (the 3D drums) is
// reported as WebGL and left to tools/playtest/drum-textures.cjs. It is a measurement: it prints every canvas and exits 0.
//
// Usage: node tools/playtest/canvas-backing.cjs                 (the four routes)
//        ROUTES=crash node tools/playtest/canvas-backing.cjs     (a part of the list)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const ROUTES = (process.env.ROUTES || 'blackjack,crash,marbles,wheel').split(',').map((r) => r.trim()).filter(Boolean);
// SCREENS=2x runs the two 2x desktops and tablets instead (1280 by 800 and 768 by 1024 at 2x; round 193, item EW); SCREENS=land3x the sideways phone at 3x (round 196, item FY); SCREENS=short the short window at 1x and 2x (round 198, item GS)
const SCREENS = process.env.SCREENS === '2x'
  ? [['1280 by 800 at 2x', 1280, 800, 2], ['768 by 1024 at 2x', 768, 1024, 2]]
  : process.env.SCREENS === 'land3x'
  ? [['844 by 390 at 3x', 844, 390, 3]]
  : process.env.SCREENS === 'short'
  ? [['568 by 320 at 1x', 568, 320, 1], ['568 by 320 at 2x', 568, 320, 2]]
  : [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 1x', 1280, 800, 1]];
const SOFT = 0.9;
const OVER = 1.5;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const route of ROUTES) {
    for (const [label, w, h, dpr] of SCREENS) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      for (let y = 0; y < 8; y++) { await page.evaluate(() => window.scrollBy(0, 500)); await page.waitForTimeout(200); }
      await page.waitForTimeout(800);
      const rows = await page.evaluate(() => {
        const dpr = window.devicePixelRatio || 1;
        return [...document.querySelectorAll('canvas')].map((c) => {
          const r = c.getBoundingClientRect();
          const webgl = !!(c.getContext && (c.__webgl || c.dataset.webgl)) || false;
          return { w: c.width, h: c.height, drawn: Math.round(r.width * dpr * 10) / 10, shown: r.width >= 4 && r.height >= 4, id: c.id || '', cls: (c.className || '').toString().slice(0, 40) };
        });
      });
      await page.close();
      const shown = rows.filter((r) => r.shown);
      if (!shown.length) { console.log(`${route} at ${label}: no canvas shown`); continue; }
      for (const r of shown) {
        const ratio = r.w / r.drawn;
        const tag = ratio < SOFT ? ' (soft: the bitmap is smaller than its box)' : ratio > OVER ? ' (over-sized: bytes and fill work)' : '';
        console.log(`${route} at ${label}: canvas ${r.id || r.cls || 'unnamed'} bitmap ${r.w} by ${r.h} px for ${r.drawn} device px, ${ratio.toFixed(2)} times${tag}`);
      }
    }
  }
  await browser.close();
  server.close();
  process.exit(0);
});
