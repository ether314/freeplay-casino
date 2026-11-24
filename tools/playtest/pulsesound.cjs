// Checks that the result pulse does not depend on the sound: with the sound off, a win or a loss still lights the game view
// (fx-win or fx-lose on #main), because the pulse is a visual. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/pulsesound.cjs   (about 10 seconds)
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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/echo', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    report.result = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const main = document.getElementById('main');
      A.setSoundOn(false); // the sound off, as the M key leaves it
      await wait(300);
      const out = {};
      for (const name of ['win', 'lose']) {
        main.classList.remove('fx-win', 'fx-lose');
        await wait(950); // let any earlier pulse finish (900 ms)
        A.sfx(name);
        await wait(60);
        out[name] = main.classList.contains(name === 'win' ? 'fx-win' : 'fx-lose');
      }
      return out;
    });
    const r = report.result;
    report.ok = r.win === true && r.lose === true && report.errors.length === 0;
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
