// Checks that the lobby's music waits for the first gesture, as browsers require. The browser runs without the autoplay
// exemption, so audio can only start on a press. On load no track should play; after one click the lobby loop should.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/gesture.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  // no autoplay flag: this is the policy a player's browser applies
  const browser = await chromium.launch();
  const report = { errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    report.beforeClick = await page.evaluate(async () => (await import('/js/audio.js')).getState().track);
    await page.mouse.click(640, 450);
    await page.waitForTimeout(1500);
    report.afterClick = await page.evaluate(async () => (await import('/js/audio.js')).getState().track);
    report.ok = report.beforeClick === null && typeof report.afterClick === 'string' && report.afterClick.length > 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok || report.errors.length) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
