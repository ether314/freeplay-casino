// The coin piles' copies the win cell fetches (art lane, round 199, item GY). For each pile class (the gold large, medium and small heaps,
// and the teal star-win medium and small heaps) on the gold and Boost Gem Rush slots, this loads the page at each screen and lists the coin-pile
// file the browser fetched for that class, from the network log. A copy's pixel width is in its name (coin-pile-166.webp is 166 px): divide it by
// the drawn heap width that tools/playtest/pile-cell.cjs prints. The ratio must be 0.9 to 1.5, or the copy must hold 39 dB against the render at the
// drawn size (the lane's bar). It is a measurement: it prints the copies and exits 0.
//
// Usage: node tools/playtest/pile-fetch.cjs     (headless, about a minute; the screens are the short 2x window and the sideways 2x phone)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const ROUTES = ['slots', 'slotsboost'];
const SCREENS = [['568 by 320 at 2x', 568, 320, 2], ['844 by 390 at 2x', 844, 390, 2]];
const CLASSES = [['gold pile-l', 'pile-l', false], ['gold pile-m', 'pile-m', false], ['gold pile-s', 'pile-s', false], ['teal pile-m', 'pile-m', true], ['teal pile-s', 'pile-s', true]];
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
  for (const route of ROUTES) {
    for (const [label, w, h, dpr] of SCREENS) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      let current = 'none';
      const fetched = [];
      page.on('request', (r) => { if (/coin-pile[^/]*\.webp$/.test(r.url())) fetched.push([current, r.url().split('/').pop()]); });
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      // start every class from no pile, so each class's copy is fetched when its own step applies it
      await page.evaluate(() => { document.querySelector('.cabinet').classList.remove('pile-l', 'pile-m', 'pile-s', 'star-win'); });
      await page.waitForTimeout(500);
      const parts = [];
      for (const [name, cls, star] of CLASSES) {
        current = name;
        await page.evaluate(([c, s]) => {
          const cab = document.querySelector('.cabinet');
          cab.classList.remove('pile-l', 'pile-m', 'pile-s', 'star-win');
          cab.classList.add(c);
          if (s) cab.classList.add('star-win');
        }, [cls, star]);
        await page.waitForTimeout(500);
        const got = [...new Set(fetched.filter(([who]) => who === name).map(([, file]) => file))];
        parts.push(`${name} ${got.join(', ') || 'none'}`);
      }
      console.log(`${route} ${label}: ${parts.join('; ')}`);
      await page.close();
    }
  }
  await browser.close();
  server.close();
  process.exit(0);
});
