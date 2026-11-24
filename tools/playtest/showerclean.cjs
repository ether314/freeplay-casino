// Checks the coin shower clears up after itself: a 10x round draws its shower on a canvas (.fx-canvas), and that canvas is gone within six
// seconds; with reduced motion no shower canvas is drawn at all. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/showerclean.cjs   (about 15 seconds)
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
    for (const [label, reduced] of [['normal', 'no-preference'], ['reduced', 'reduce']]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: reduced });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(e.message));
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      report[label] = await page.evaluate(async () => {
        const S = await import('/js/store.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const canvases = () => document.querySelectorAll('canvas.fx-canvas').length;
        const before = canvases();
        S.placeBet(500); S.payout(5000); S.finishRound(); // 10x: the shower and the banner
        await wait(800);
        const during = canvases();
        await wait(6000);
        return { before, during, afterSixSeconds: canvases() };
      });
      await context.close();
    }
    const n = report.normal, r = report.reduced;
    report.ok = n.before === 0 && n.during >= 1 && n.afterSixSeconds === 0
      && r.before === 0 && r.during === 0 && r.afterSixSeconds === 0 && report.errors.length === 0;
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
