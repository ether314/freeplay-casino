// Checks the daily tokens claim plays one coin shower: on the lobby, pressing COLLECT plays one `coins` call (the shower), and the
// button is gone once it has been collected. Serves the repo on a free port for the run only. Usage: node tools/playtest/dailycoins.cjs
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
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.addInitScript(() => { window.__sfxLog = []; });
    // a fresh profile has already collected today; seed an old claim date and an empty purse so COLLECT is due
    await page.addInitScript(() => { localStorage.setItem('freeplay.v1', JSON.stringify({ claimedDay: '2000-01-01', balance: 0 })); });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('.claim .btn-primary', { timeout: 15000 });
    await page.waitForTimeout(600);
    const before = await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'coins').length);
    // a dispatched click: the element is visible, and the shower is the click handler's, so no pointer hit-test is needed here
    await page.evaluate(() => document.querySelector('.claim .btn-primary').click());
    await page.waitForTimeout(500);
    report.coinsOnCollect = (await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'coins').length)) - before;
    report.buttonGone = (await page.locator('.claim .btn-primary').count()) === 0;
    report.ok = report.coinsOnCollect === 1 && report.buttonGone && report.errors.length === 0;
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
