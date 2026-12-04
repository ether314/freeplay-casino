// The Gem Rush big-win banner's crest (art lane, round 192, item EQ). The gold and Boost banners carry a winged crest drawn by
// `.bw.gem-tier .bw-inner::after` (css/scene.css): its width is clamp(110px, 36vw, 170px), and its picture is the 384 px crest of
// assets/machine/crest-gem.webp (gold) or crest-gem-boost.webp (Boost), or the 256 px copy on a 1x screen (a media rule, round 192).
// On the Gem Rush slots and the Boost slots, at 390 by 844 at 3x, 320 by 568 at 2x (round 244, item XU), 1280 by 800 at 2x and 1280 by 800 at 1x, this opens a big-win banner the way
// js/games/slots.js does (winBanner, then the gem-tier class), and prints the crest's file, its computed box and the device width it is drawn at.
// tools/assets/bigwin-crest-psnr.py measures each copy at those widths. It is a measurement: it prints and exits 0.
//
// Usage: node tools/playtest/bigwin-crest.cjs     (headless, about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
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
  for (const route of ['slots', 'slotsboost']) {
    for (const [label, w, h, dpr] of [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 2x', 1280, 800, 2], ['1280 by 800 at 1x', 1280, 800, 1], ['844 by 390 at 3x', 844, 390, 3], ['320 by 568 at 2x', 320, 568, 2], ['568 by 320 at 1x', 568, 320, 1], ['568 by 320 at 2x', 568, 320, 2], ['412 by 915 at 2.625', 412, 915, 2.625], ['360 by 800 at 3', 360, 800, 3]]) {  // queue 417 item 3 added the two Android classes (art lane); the short windows were added in round 198 (item GU)  // the sideways 3x was added in round 196 (item GL)
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const files = [];
      page.on('request', (r) => { if (/crest-gem[^/]*\.webp$/.test(r.url())) files.push(r.url().split('/').pop()); });
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForTimeout(2000);
      const row = await page.evaluate(async () => {
        const fx = await import('/js/fx.js');
        fx.winBanner('BIG WIN', 500);
        await new Promise((r) => setTimeout(r, 300));
        const bw = [...document.querySelectorAll('.bw')].pop();
        if (!bw) return null;
        bw.classList.add('gem-tier');
        await new Promise((r) => setTimeout(r, 1500));
        const inner = bw.querySelector('.bw-inner');
        const cs = getComputedStyle(inner, '::after');
        const dpr = window.devicePixelRatio || 1;
        const scale = inner.getBoundingClientRect().width / (inner.offsetWidth || 1);
        return { crestDevice: +(parseFloat(cs.width) * scale * dpr).toFixed(1) };
      });
      const copies = [...new Set(files)].join(', ') || 'none';
      console.log(`${route} at ${label}: crest drawn ${row ? row.crestDevice : 'not shown'} device px, fetched ${copies}`);
      await page.close();
    }
  }
  await browser.close();
  server.close();
  process.exit(0);
});
