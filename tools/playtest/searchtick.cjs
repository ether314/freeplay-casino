// Checks the lobby search box ticks once when it gets focus, and not for each letter typed. Serves the repo on a free port for
// the run only. Usage: node tools/playtest/searchtick.cjs   (about 10 seconds)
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
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('.game-search', { timeout: 15000 });
    await page.waitForTimeout(900);
    await page.evaluate(async () => { (await import('/js/audio.js')).setSoundOn(true); });
    const ticks = () => page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'tick').length);
    const before = await ticks();
    await page.locator('.game-search').focus();
    await page.waitForTimeout(200);
    const onFocus = (await ticks()) - before;
    await page.keyboard.type('dic', { delay: 80 });
    await page.waitForTimeout(200);
    const onTyping = (await ticks()) - before - onFocus;
    report.ticksOnFocus = onFocus;
    report.ticksWhileTyping = onTyping;
    report.ok = onFocus === 1 && onTyping === 0 && report.errors.length === 0;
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
