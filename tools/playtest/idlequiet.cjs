// Checks the lobby makes no sound while it sits idle: ten seconds with no input, and the sound log holds no calls (the watchers and the
// ambient animations do not play anything on their own). Serves the repo on a free port for the run only. Usage: node tools/playtest/idlequiet.cjs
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
    await page.waitForTimeout(1500);
    await page.evaluate(async () => { const A = await import('/js/audio.js'); A.setSoundOn(true); window.__sfxLog = []; });
    await page.waitForTimeout(10000);
    report.soundsWhileIdle = await page.evaluate(() => window.__sfxLog.map((c) => c.name));
    report.ok = report.soundsWhileIdle.length === 0 && report.errors.length === 0;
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
