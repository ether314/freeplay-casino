// Checks one stop sound per reel on each slot machine: after one spin settles, the sound log holds as many stop calls (`stop`, or
// `reelstop` on some machines) as the screen has reels (`.reel` elements). Serves the repo on a free port for the run only.
// Usage: node tools/playtest/stopcount.cjs   (about 40 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const ROUTES = (process.env.ROUTES || 'slots,slotsboost,vaultrush,vaultboost,gem3d,gemhd').split(',');
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, errors: [] };
  try {
    for (const route of ROUTES) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => report.errors.push(route + ': ' + e.message));
      await page.addInitScript(() => { window.__sfxLog = []; });
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      await page.locator('#main button', { hasText: /^₿1$/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.evaluate(() => { window.__sfxLog = []; });
      await page.locator('#main button', { hasText: /^\s*Spin\s*$/i }).first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(6000); // a spin settles in a few seconds
      const stops = await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'stop' || c.name === 'reelstop').length);
      // the slot kit (js/games/slotkit.js) builds five reels; the 3D machines draw theirs on a canvas, so they have no .reel elements
      const domReels = await page.evaluate(() => document.querySelectorAll('#main .reel').length);
      const reels = domReels || 5;
      report.routes[route] = { stops, reels, reelsFrom: domReels ? 'dom' : 'kit', ok: stops === reels };
      await page.close();
    }
    report.ok = Object.values(report.routes).every((r) => r.ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
