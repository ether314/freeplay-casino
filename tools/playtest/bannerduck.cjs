// Checks that the big-win banner steps the music back for about two seconds, then returns it. Reads the music bus gain (not the
// sound effects): normal, during the banner, and after it. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/bannerduck.cjs   (about 10 seconds)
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
    await page.waitForTimeout(600);
    report.result = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const F = await import('/js/fx.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      A.setMusic(true);
      A.setTrack('lobby');
      await wait(1000);
      const before = A.musicGain();
      F.winBanner('BIG WIN', 100);
      await wait(600);
      const during = A.musicGain();
      await wait(2000); // the duck ends about 2 seconds after the banner
      const after = A.musicGain();
      return { before, during, after };
    });
    const r = report.result;
    report.ok = r.before > 0.6 && r.during < 0.3 && r.after > 0.6 && report.errors.length === 0;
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
