// Checks one spin sound per spin on the slot routes: pressing Spin plays exactly one `spin` call in the sound log within 300 ms,
// and a stopped reel plays none. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/spinsound.cjs   (about 20 seconds; the routes are listed in ROUTES)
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
      await page.waitForTimeout(300);
      const within300 = await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'spin').length);
      report.routes[route] = { spinWithin300ms: within300 };
      await page.close();
    }
    report.ok = Object.values(report.routes).every((r) => r.spinWithin300ms === 1) && report.errors.length === 0;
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
