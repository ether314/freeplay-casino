// Checks Turbo is about twice as fast, as the README says: a slot spin, timed from the Spin press to the fifth reel stop, takes between
// 0.35 and 0.75 of the normal time with Turbo on (the pacing predicts about 0.42). Serves the repo on a free port for the run only.
// Usage: node tools/playtest/turbospeed.cjs   (about 20 seconds)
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
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('#main button', { hasText: /^₿1$/ }).first().click({ timeout: 800 }).catch(() => {});
    const spinOnce = async (turbo) => {
      await page.evaluate(async (on) => { const S = await import('/js/store.js'); S.setTurbo(on); }, turbo);
      await page.waitForTimeout(300);
      await page.evaluate(() => { window.__sfxLog = []; });
      const t0 = Date.now();
      await page.locator('#main button', { hasText: /^\s*Spin\s*$/i }).first().click({ timeout: 2000 });
      // the slot machines stop each reel with reelstop (the kit uses stop); wait for the fifth, then let the machine settle
      await page.waitForFunction(() => window.__sfxLog.filter((c) => c.name === 'stop' || c.name === 'reelstop').length >= 5, null, { timeout: 15000, polling: 20 });
      const ms = Date.now() - t0;
      await page.waitForTimeout(2500);
      return ms;
    };
    report.normalMs = await spinOnce(false);
    report.turboMs = await spinOnce(true);
    report.ratio = +(report.turboMs / report.normalMs).toFixed(2);
    report.ok = report.ratio >= 0.35 && report.ratio <= 0.75 && report.errors.length === 0;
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
