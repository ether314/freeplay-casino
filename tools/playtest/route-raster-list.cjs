// The raster pictures of the play screens and the device width each is drawn at (art lane, round 191, item EL). For each route in ROUTES (default:
// the slots, Chuck-a-Luck, Blackjack, Crash, Lucky Wheel and Marble screens, plus the Vault Rush and Gem Rush HD machines) at 390 by 844 at 3x
// and 1280 by 800 at 1x, this lists every decoded raster picture (webp, png, jpg) the page shows, with its path relative to the page and its
// drawn device width. JSON lines, one per picture and screen, for tools/assets/lobby-raster-psnr.py (its mapping covers the play pictures
// too). The 3D drums draw their symbols as WebGL textures, which are not in the DOM; `tools/playtest/drum-textures.cjs` measures those, and a
// route that reports no picture here is a canvas-only route (the route's name is printed to stderr).
//
// Usage: node tools/playtest/route-raster-list.cjs > route-raster.jsonl     (headless, a few minutes: 9 routes at 2 screens)
//        ROUTES=blackjack,crash node tools/playtest/route-raster-list.cjs   (a part of the list)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const ROUTES = (process.env.ROUTES || 'slots,slotsboost,vaultrush,gemhd,blackjack,chuckaluck,crash,marbles,wheel').split(',').map((r) => r.trim()).filter(Boolean);
// SCREENS=2x runs the two 2x desktops and tablets instead (1280 by 800 and 768 by 1024 at 2x; round 192, item EP)
// SCREENS=land runs the two landscape screens (1024 by 768 at 2x and a 844 by 390 phone at 3x; round 194, item FR)
// SCREENS=wide2x runs the two wide 2x desktops (1920 by 1080 and 2560 by 1440 at 2x; round 218, item NP: the coin's copy was under the bar on the wide 2x desktop, round 217's ML)
const SCREENS = process.env.SCREENS === '2x'
  ? [['1280 by 800 at 2x', 1280, 800, 2], ['768 by 1024 at 2x', 768, 1024, 2]]
  : process.env.SCREENS === 'land'
  ? [['1024 by 768 at 2x', 1024, 768, 2], ['844 by 390 at 3x', 844, 390, 3]]
  : process.env.SCREENS === 'land1x'
  ? [['568 by 320 at 1x', 568, 320, 1]]
  : process.env.SCREENS === 'wide2x'
  ? [['1920 by 1080 at 2x', 1920, 1080, 2], ['2560 by 1440 at 2x', 2560, 1440, 2]]
  : process.env.SCREENS === 'wide1x'
  ? [['1920 by 1080 at 1x', 1920, 1080, 1], ['2560 by 1440 at 1x', 2560, 1440, 1]]
  : process.env.SCREENS === 'mid1x'
  ? [['1366 by 768 at 1x', 1366, 768, 1], ['1024 by 768 at 1x', 1024, 768, 1]]
  : process.env.SCREENS === 'phone3x'
  ? [['412 by 915 at 3x', 412, 915, 3], ['430 by 932 at 3x', 430, 932, 3]]
  : process.env.SCREENS === 'small'
  ? [['360 by 740 at 3x', 360, 740, 3], ['375 by 667 at 2x', 375, 667, 2]]
  : process.env.SCREENS === 'phone2x'
  ? [['390 by 844 at 2x', 390, 844, 2], ['360 by 640 at 2x', 360, 640, 2]]
  : process.env.SCREENS === 'tablet2x'
  ? [['820 by 1180 at 2x', 820, 1180, 2], ['1024 by 1366 at 2x', 1024, 1366, 2]]
  : process.env.SCREENS === 'narrow2x'
  ? [['320 by 568 at 2x', 320, 568, 2]]
  : process.env.SCREENS === 'sideways1x'
  ? [['844 by 390 at 1x', 844, 390, 1]]
  : [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 1x', 1280, 800, 1]];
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
        const out = [];
        const dpr = window.devicePixelRatio || 1;
        for (const img of document.images) {
          if (!img.complete || !img.naturalWidth) continue;
          const r = img.getBoundingClientRect();
          if (r.width < 4) continue;
          const cur = img.currentSrc || img.src;
          const rel = decodeURIComponent(new URL(cur).pathname).replace(/^\//, '');
          if (!/\.(webp|png|jpe?g)$/i.test(rel)) continue;
          out.push({ rel, drawn: Math.round(r.width * dpr * 10) / 10 });
        }
        // CSS background pictures (the SPIN face, the coin and card faces, the ribbon): the box each one fills, and the copy the browser
        // takes for this density (an image-set's candidate with the smallest density that is at least the screen's)
        const pick = (bgi) => {
          if (!bgi || bgi === 'none') return null;
          const isSet = bgi.startsWith('image-set(');
          const urls = [...bgi.matchAll(/url\("?([^")]+)"?\)(?:\s+([0-9.]+)x)?/g)].map((m) => ({ url: m[1], d: m[2] ? parseFloat(m[2]) : 1 }));
          if (!urls.length) return null;
          const chosen = isSet ? (urls.filter((u) => u.d >= dpr).sort((a, b) => a.d - b.d)[0] || urls.sort((a, b) => b.d - a.d)[0]) : urls[0];
          const rel = decodeURIComponent(new URL(chosen.url, location.href).pathname).replace(/^\//, '');
          return /\.(webp|png|jpe?g)$/i.test(rel) ? rel : null;
        };
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) continue;
          const scale = r.width / (el.offsetWidth || 1);
          for (const pseudo of ['', '::before', '::after']) {
            const cs = pseudo ? getComputedStyle(el, pseudo) : getComputedStyle(el);
            const rel = pick(cs.backgroundImage);
            if (!rel) continue;
            const w = pseudo ? parseFloat(cs.width) * scale : r.width;
            if (!(w >= 4)) continue;
            out.push({ rel, drawn: Math.round(w * dpr * 10) / 10 });
          }
        }
        return out;
      });
      await page.close();
      const seen = new Set();
      let count = 0;
      for (const r of rows) {
        const key = r.rel + '@' + r.drawn;
        if (seen.has(key)) continue;
        seen.add(key);
        count++;
        console.log(JSON.stringify({ screen: `${route} ${label}`, rel: r.rel, drawn: r.drawn }));
      }
      if (!count) process.stderr.write(`no DOM raster picture on ${route} at ${label} (canvas or WebGL only)\n`);
    }
  }
  await browser.close();
  server.close();
  process.exit(0);
});
