// Checks the plinko cue: on #/plinko a round that returns five times the stake plays one `coins` call, and one at four times plays
// none. Rounds go through the store, as real ones do (amounts in cents). Serves the repo on a free port for the run only.
// Usage: node tools/playtest/plinkocoins.cjs   (about 10 seconds)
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
    await page.goto(base + '#/plinko', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    report.result = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const coins = () => window.__sfxLog.filter((c) => c.name === 'coins').length;
      window.__sfxLog = [];
      S.placeBet(500); S.payout(2500); S.finishRound(); // five times the stake
      await wait(1000);
      const atFive = coins();
      window.__sfxLog = [];
      S.placeBet(500); S.payout(2000); S.finishRound(); // four times the stake
      await wait(1000);
      const atFour = coins();
      return { atFive, atFour };
    });
    const r = report.result;
    report.ok = r.atFive === 1 && r.atFour === 0 && report.errors.length === 0;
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
