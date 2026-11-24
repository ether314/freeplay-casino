// Checks the crash game's climb ticks are rate-limited: while the multiplier climbs, the game plays tick at most every 400 ms, so
// a three-second climb gives at most about nine ticks, and at least one. Bets (up to four rounds, as a round can crash before a tick), then
// counts the tick calls in the sound log.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/climbtick.cjs   (about 15 seconds)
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
    await page.goto(base + '#/crash', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    // the crash point is random: a round can end before its first tick, so try up to four rounds
    let ticks = 0; let attempts = 0;
    for (attempts = 1; attempts <= 4 && ticks === 0; attempts++) {
      await page.locator('#main button', { hasText: /^₿5$/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.locator('#main button', { hasText: /^Bet$/ }).first().click({ timeout: 800 }).catch(() => {});
      const first = await page.waitForFunction(() => window.__sfxLog.some((c) => c.name === 'tick'), null, { timeout: 4000, polling: 20 }).then(() => true, () => false);
      if (!first) { await page.waitForTimeout(2500); continue; }
      // count the ticks over the next three seconds of the climb
      const t0 = await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'tick').length);
      await page.waitForTimeout(3000);
      ticks = (await page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'tick').length)) - t0 + 1; // the first tick is counted too
    }
    report.attempts = attempts - 1;
    report.ticksInClimbWindow = ticks;
    report.ok = ticks >= 1 && ticks <= 9 && report.errors.length === 0;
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
