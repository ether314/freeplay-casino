// Checks Repeat Roll starts its dice-family loop (item 176: it rolls one six-sided die, so it belongs with the dice games, not the
// shared lounge loop). The dice games take turns through the family's loops (js/songs/families.js), and Repeat Roll's turn is Dice
// Rally. Opens #/repeatroll and #/repeatrollboost on fresh pages, reads the track each one starts and checks it is audible (not
// silent) once it plays. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/repeatrolltrack.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const ROUTES = ['repeatroll', 'repeatrollboost'];
const EXPECT = 'Dice Rally';
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { routes: {}, errors: [] };
  try {
    for (const route of ROUTES) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => report.errors.push(route + ': ' + e.message));
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      report.routes[route] = await page.evaluate(async () => {
        const A = await import('/js/audio.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        A.setMusic(true);
        await wait(900);
        let peak = 0;
        for (let i = 0; i < 40; i++) { peak = Math.max(peak, A.getLevel()); await wait(25); }
        return { track: A.getState().track, peak: +peak.toFixed(3) };
      });
      const r = report.routes[route];
      r.ok = r.track === EXPECT && r.peak >= 0.05;
      await page.close();
    }
    report.ok = ROUTES.every((k) => report.routes[k].ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
