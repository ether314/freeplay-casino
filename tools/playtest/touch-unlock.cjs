// Checks the first tap starts the sound on a phone. The page gets a touch screen and no autoplay flag. The first resume() call is
// refused and the context reports 'suspended' until a resume() succeeds, as a touch pointerdown that is not a user activation can
// leave it (Chromium starts a context made during a tap, so the refusal is simulated). The unlock must keep listening through the rest
// of that tap (pointerup, click, touchend) and try again. Passes when no sound starts before a tap, the context runs and one song sounds
// after the first tap, and it still runs after a second tap.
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
    await page.addInitScript(() => {
      const proto = AudioContext.prototype;
      const real = proto.resume;
      let stateGet = null; // 'state' is an accessor on BaseAudioContext.prototype in Chromium
      for (let o = proto; o && !stateGet; o = Object.getPrototypeOf(o)) stateGet = Object.getOwnPropertyDescriptor(o, 'state')?.get ?? null;
      let blocked = true;
      let refusals = 1;
      Object.defineProperty(proto, 'state', {
        configurable: true,
        get() {
          const s = stateGet.call(this);
          return blocked && s === 'running' ? 'suspended' : s;
        },
      });
      proto.resume = function resume() {
        if (refusals > 0) {
          refusals -= 1;
          return Promise.reject(new DOMException('refused: no user activation yet', 'NotAllowedError'));
        }
        blocked = false;
        return real.call(this);
      };
    });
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
    report.ok = report.beforeTap.started === false && report.afterTap1.running === true && report.afterTap1.songs === 1
      && report.afterTap2.running === true && report.errors.length === 0;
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
