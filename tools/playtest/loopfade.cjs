// Checks the music fades: a new loop ramps in from silence over about 0.7 seconds (it is not cut in), and when the route changes the old
// loop fades out and is gone within about two seconds. Reads each loop's bus gain with trackState(). Serves the repo on a free port.
// Usage: node tools/playtest/loopfade.cjs   (about 10 seconds)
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
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    // the level meter reads the sound, so the fades are measured from it: the bus gain is set in advance, so its value does not show a ramp
    report.fadeIn = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const avg = async (ms) => { let s = 0; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { s += A.getLevel(); n++; await wait(15); } return s / n; };
      A.setMusic(true);
      A.setTrack(null); await wait(2500);
      A.setTrack('tumble'); // Dice Hall
      const early = await avg(300);   // 0 to 0.3 s, while the loop ramps up
      await wait(700);
      const later = await avg(300);   // 1.0 to 1.3 s, at full level
      return { early: +early.toFixed(3), later: +later.toFixed(3) };
    });
    report.fadeOut = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const avg = async (ms) => { let s = 0; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { s += A.getLevel(); n++; await wait(15); } return s / n; };
      A.setTrack('lobby'); await wait(2000);
      const before = await avg(300);
      A.setTrack(null);               // the loop fades out
      const early = await avg(300);   // 0 to 0.3 s after the stop
      await wait(800);
      const late = await avg(300);    // 1.1 to 1.4 s after the stop
      await wait(700);
      const stillThere = A.trackState().length;  // the loop is removed after its fade
      return { before: +before.toFixed(3), early: +early.toFixed(3), late: +late.toFixed(3), loopsLeft: stillThere };
    });
    const f = report.fadeIn, o = report.fadeOut;
    report.ok = f.later > 0.05 && f.early < 0.5 * f.later
      && o.before > 0.05 && o.late < 0.3 * o.early && o.loopsLeft === 0 && report.errors.length === 0;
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
