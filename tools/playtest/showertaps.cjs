// Checks the coin shower does not block taps: its canvas (a full-screen .fx-canvas) has pointer-events none, so a tap during a 10x round's
// shower reaches the control underneath. The big-win banner is a separate layer that closes on a tap (by design); it is reported, not judged. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/showertaps.cjs   (about 10 seconds)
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
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    report.result = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const btn = document.querySelector('.sound-btn');
      const r = btn.getBoundingClientRect();
      const at = () => { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.closest('.sound-btn') ? 'button' : (e.className || e.tagName).toString()) : 'none'; };
      const before = at();
      S.placeBet(500); S.payout(5000); S.finishRound(); // 10x: the shower starts
      await wait(700);
      const canvas = document.querySelector('canvas.fx-canvas');
      const pointerEvents = canvas ? getComputedStyle(canvas).pointerEvents : 'no canvas';
      const during = at(); // the banner's layer, which closes on a tap
      return { before, pointerEventsOfShower: pointerEvents, whatIsAboveTheButton: during };
    });
    report.ok = report.result.before === 'button' && report.result.pointerEventsOfShower === 'none' && report.errors.length === 0;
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
