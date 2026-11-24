// Checks the chip burst (item 172): a round that returns three times the stake throws a burst of coins from the stage, a round
// that returns 1.5 times does not, a round at ten times leaves it to the coin shower, and reduced motion throws none. Each round
// goes through the store (placeBet, payout, finishRound), as a real round does, on a fresh page. The burst's coins must be gone
// after about 2 seconds, so no layer is left behind. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/chipburst.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const MIN_CHIPS = 8; // a 3x burst throws ten coins; eight is the floor the check accepts
const SCENARIOS = [
  { name: '1.5x', mult: 1.5, reduce: false, want: 'none' },
  { name: '3x', mult: 3, reduce: false, want: 'burst' },
  { name: '3x reduced motion', mult: 3, reduce: true, want: 'none' },
  { name: '10x', mult: 10, reduce: false, want: 'none' },
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { rounds: {}, errors: [] };
  try {
    for (const s of SCENARIOS) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: s.reduce ? 'reduce' : 'no-preference' });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(s.name + ': ' + e.message));
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(800);
      report.rounds[s.name] = await page.evaluate(async (m) => {
        const S = await import('/js/store.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // amounts are in cents: a bet of 500 is 5.00, and the watcher reads a return of m times it
        S.placeBet(500);
        S.payout(Math.round(500 * m));
        S.finishRound();
        await wait(400);
        const chips = document.querySelectorAll('.fx-chip').length;
        await wait(2000);
        const left = document.querySelectorAll('.fx-chip-layer, .fx-chip').length;
        return { chips, leftAfter2s: left };
      }, s.mult);
      const r = report.rounds[s.name];
      r.want = s.want;
      r.ok = s.want === 'burst' ? r.chips >= MIN_CHIPS && r.leftAfter2s === 0 : r.chips === 0 && r.leftAfter2s === 0;
      await context.close();
    }
    report.ok = Object.values(report.rounds).every((r) => r.ok) && report.errors.length === 0;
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
