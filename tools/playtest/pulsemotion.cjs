// Checks the result pulse under reduced motion. A loss sound pulses the game view (js/fx.js), which adds the fx-lose class;
// with prefers-reduced-motion the CSS must turn that animation off, and without it the animation must run. Plays one route
// in two browser contexts and reads the computed animation on #main while the pulse shows. Serves the repo on a free port.
// Usage: node tools/playtest/pulsemotion.cjs   (about 10 seconds)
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
    for (const [label, reducedMotion] of [['normal', 'no-preference'], ['reduced', 'reduce']]) {
      const context = await browser.newContext({ reducedMotion, viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(label + ': ' + e.message));
      await page.goto(base + '#/echo', { waitUntil: 'load' });
      await page.waitForTimeout(800);
      report[label] = await page.evaluate(async () => {
        const A = await import('/js/audio.js');
        const main = document.getElementById('main');
        A.sfx('lose'); // a loss sound pulses the view
        await new Promise((r) => setTimeout(r, 60));
        return { hasClass: main.classList.contains('fx-lose'), animationName: getComputedStyle(main).animationName };
      });
      await context.close();
    }
    const normalOk = report.normal.hasClass && report.normal.animationName === 'fx-lose';
    const reducedOk = report.reduced.hasClass && report.reduced.animationName === 'none';
    report.ok = normalOk && reducedOk;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok || report.errors.length) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
