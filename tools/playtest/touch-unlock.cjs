// Checks the first tap starts the sound on a phone. The page gets a touch screen and no autoplay flag, so the browser's own
// user-gesture rule applies. The first tap's pointerdown may not count as a user activation, so the unlock must keep listening
// until the audio context runs. Passes when no sound starts before a tap, the context runs after one or two taps, and one song sounds.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/touch-unlock.cjs   (about 10 seconds)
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
  const browser = await chromium.launch();
  const report = { errors: [] };
  try {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const audio = () => page.evaluate(async () => {
      const m = await import('/js/audio.js');
      return { started: m.started(), running: m.getState().running, songs: m.trackState().length };
    });
    report.beforeTap = await audio();
    // a tap on an empty corner of the page (a touch, then the browser's own tap events)
    await page.touchscreen.tap(4, 4);
    await page.waitForTimeout(400);
    report.afterTap1 = await audio();
    await page.touchscreen.tap(4, 4);
    await page.waitForTimeout(800);
    report.afterTap2 = await audio();
    report.ok = report.beforeTap.started === false && report.afterTap2.running === true && report.afterTap2.songs === 1 && report.errors.length === 0;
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
