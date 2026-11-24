// Checks the Sound button's equalizer bars follow the output level, as the README says: with the sound on and music playing,
// each bar's height (the --h property) changes over time; with the sound off, the heights hold still.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/eqbars.cjs   (about 10 seconds)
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
    // sample the three bars' heights every 100 ms for 1.5 seconds; return the largest change any bar shows
    const sample = () => page.evaluate(async () => {
      const bars = [...document.querySelectorAll('.sound-btn .eq i')];
      const seen = bars.map(() => []);
      for (let k = 0; k < 15; k++) {
        bars.forEach((b, i) => seen[i].push(parseFloat(b.style.getPropertyValue('--h')) || 0));
        await new Promise((r) => setTimeout(r, 100));
      }
      return Math.max(...seen.map((v) => Math.max(...v) - Math.min(...v)));
    });
    report.onChange = await page.evaluate(async () => {
      const A = await import('/js/audio.js');
      A.setSoundOn(true);
      A.setTrack('lobby');
    });
    await page.waitForTimeout(1200);
    report.movingWithSound = await sample();
    await page.evaluate(async () => (await import('/js/audio.js')).setSoundOn(false));
    await page.waitForTimeout(2000); // the analyser's level falls away over about a second
    report.movingWithoutSound = await sample();
    report.ok = report.movingWithSound > 0.1 && report.movingWithoutSound < 0.03 && report.errors.length === 0;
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
