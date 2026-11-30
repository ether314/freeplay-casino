// How long a die box stays blank on its first roll of a face on a slow connection. js/dice-faces.js replaces a glyph with the
// face's picture, so until the WebP has decoded the box shows nothing (its background is removed when it has a face). Each face
// value is measured in a fresh browser context (a cold cache), with the network throttled to Fast 3G, on Chuck-a-luck at 390 px
// and 3x. Prints the milliseconds from the glyph's change to the picture's decode.
//
// Usage: node tools/playtest/dice-blank.cjs
// Recorded in the art lane's round one hundred and forty-five (RD). Before js/dice-faces.js preloaded the faces: 596 to 676 ms a
// face. After: about 10 ms (the poll step). A blank of 100 ms or more on Fast 3G is the bar.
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

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const results = [];
  for (const face of [1, 2, 3, 4, 5, 6]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', FAST3G);
    await page.goto(`${base}#/chuckaluck`, { waitUntil: 'load' });
    // wait for the route's own boxes and their pictures (face 1 loads with them)
    await page.waitForFunction(() => document.querySelectorAll('.ck-die img.die-face').length > 0, null, { timeout: 60000 }).catch(() => {});
    // the first face's page also starts the other five (js/dice-faces.js preloadFaces). Let those settle: a player's first roll comes
    // seconds after the page opens. Without the preload they are never requested, so this waits its full eight seconds and then measures cold.
    await page.waitForFunction(() => [1, 2, 3, 4, 5, 6].every((n) => performance.getEntriesByType('resource').some((e) => e.name.endsWith(`face-${n}.webp`) && e.responseEnd > 0)), null, { timeout: 8000 }).catch(() => {});
    const ms = await page.evaluate(async (face) => {
      const el = document.createElement('div');
      el.className = 'ck-die';
      el.style.position = 'fixed';
      el.style.left = '0';
      el.style.top = '0';
      el.textContent = String.fromCodePoint(0x2680 + face - 1);
      document.body.appendChild(el);
      const t0 = performance.now();
      while (performance.now() - t0 < 30000) {
        const img = el.querySelector('img.die-face');
        if (img && img.complete && img.naturalWidth > 0) {
          const t = performance.now() - t0;
          el.remove();
          return t;
        }
        await new Promise((r) => setTimeout(r, 10));
      }
      el.remove();
      return -1;
    }, face);
    results.push({ face, blankMs: Math.round(ms) });
    await ctx.close();
  }
  for (const r of results) console.log(`face ${r.face}: blank ${r.blankMs} ms on Fast 3G (cold cache)`);
  const worst = Math.max(...results.map((r) => r.blankMs));
  console.log(`worst ${worst} ms; bar 100 ms: ${worst >= 100 ? 'over: a face is not ready before a roll (check the preload in js/dice-faces.js)' : 'under: every face is ready before a roll'}`);
  await browser.close();
  server.close();
});
