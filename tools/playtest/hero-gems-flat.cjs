// The flat hero's gems when WebGL is off (art lane, round 188, item KI). With WebGL off the lobby builds the flat hero, whose four gems are
// `img.sym3d` pictures from `heroGems()` in js/lobby.js (the 144, 288 and 384 px copies of assets/symbols-3d/webp). At 1280 by 800 at 1x and
// 390 by 844 at 3x this reads each gem's fetched file, its decoded width and its drawn device width. It is a measurement: it prints every gem
// and exits 0. A gem under 0.9 times is soft: judge it by PSNR of the copy against assets/symbols-3d/<name>.png at its drawn size (bar 39 dB),
// as the art lane does for the other pictures. A gem over 1.5 times is over-sized, which is bytes only.
//
// Usage: node tools/playtest/hero-gems-flat.cjs     (headless, about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SCREENS = [['1280 by 800 at 1x', 1280, 800, 1], ['390 by 844 at 3x', 390, 844, 3]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  // WebGL off: the lobby's threeDPlanned() is false, so the flat hero and its gems are built
  const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
  for (const [label, w, h, dpr] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const rows = await page.evaluate(async () => {
      const gl = !!document.createElement('canvas').getContext('webgl');
      const hero = document.querySelector('.hero-card');
      const out = { webgl: gl, flat: hero ? hero.classList.contains('flat-hero') : null, gems: [] };
      for (const img of document.querySelectorAll('.hero-gems img')) {
        const r = img.getBoundingClientRect();
        const i = new Image();
        i.src = img.currentSrc || img.src;
        await i.decode().catch(() => {});
        out.gems.push({ file: (img.currentSrc || img.src).split('/').pop(), natural: i.naturalWidth, drawn: +(r.width * (window.devicePixelRatio || 1)).toFixed(1), shown: r.width > 0 });
      }
      return out;
    });
    console.log(`${label}: WebGL ${rows.webgl ? 'on' : 'off'}, flat hero ${rows.flat === null ? 'not found' : rows.flat ? 'yes' : 'no'}`);
    for (const g of rows.gems) {
      const ratio = g.natural / g.drawn;
      const tag = !g.shown ? ' (hidden)' : ratio < 0.9 ? ' (soft: judge by PSNR)' : ratio > 1.5 ? ' (over-sized, bytes only)' : '';
      console.log(`  ${g.file} at ${g.natural} px for ${g.drawn} device px, ${ratio.toFixed(2)} times${tag}`);
    }
    await page.close();
  }
  await browser.close();
  server.close();
  process.exit(0);
});
