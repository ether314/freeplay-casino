// Checks Gem Rush picks a tune at random each time the machine opens: ten fresh pages open the slots route, and the loops they play must
// include at least two different titles. Serves the repo on a free port for the run only. Usage: node tools/playtest/gemtunes.cjs (about 40 seconds)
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
  const report = { titles: [], errors: [] };
  try {
    for (let k = 0; k < 10; k++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => report.errors.push(e.message));
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.waitForTimeout(700);
      // music starts with the sound on: turning it on plays the loop the route asked for
      report.titles.push(await page.evaluate(async () => { const A = await import('/js/audio.js'); A.setMusic(true); await new Promise((r) => setTimeout(r, 300)); return A.getState().track; }));
      await page.close();
    }
    report.distinct = [...new Set(report.titles)];
    report.ok = report.distinct.length >= 2 && report.errors.length === 0;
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
