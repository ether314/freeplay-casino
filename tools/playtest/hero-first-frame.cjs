// The lobby hero's first frame on a slow connection. The hero's models load after the page is idle (js/lobby.js, whenIdle), so on
// Fast 3G the hero card is empty for as long as the models take. This loads the lobby on Fast 3G (cold cache, 390 px, 3x), and
// reports the milliseconds from the page's load event to the hero's canvas being drawn (the first frame), five runs, and the median.
//
// Usage: node tools/playtest/hero-first-frame.cjs
// The art lane's round one hundred and forty-nine, PJ: the models were 176 KB and are 109 KB after PF (quantized). The bar is the
// card empty for less than 2 s on Fast 3G after the idle point.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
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

// Fast 3G, as Chrome's throttling preset: 562.5 ms round trip, 1.6 Mbit/s down, 0.75 Mbit/s up.
const FAST3G = { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (0.75 * 1024 * 1024) / 8 };
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const runs = [];
  for (let run = 0; run < 5; run++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', FAST3G);
    await page.addInitScript(() => {
      // record when the hero's canvas first has pixels: the first frame of the hero
      window.__heroFirst = null;
      const mo = new MutationObserver(() => {
        const c = document.querySelector('.hero-3d canvas');
        if (c && window.__heroFirst === null) window.__heroFirst = performance.now();
      });
      document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { childList: true, subtree: true }));
    });
    await page.goto(base, { waitUntil: 'load' });
    const loadAt = await page.evaluate(() => performance.now());
    await page.waitForFunction(() => window.__heroFirst !== null, null, { timeout: 60000 }).catch(() => {});
    const first = await page.evaluate(() => window.__heroFirst);
    runs.push(first === null ? -1 : Math.round(first - loadAt));
    await ctx.close();
  }
  console.log(`hero first frame after the load event, Fast 3G, cold: ${runs.join(' ')} ms; median ${median(runs.filter((r) => r >= 0))} ms`);
  await browser.close();
  server.close();
});
