// Checks two store-level rules on the round feedback and the chip ledger. Two 10x rounds in the same tick announce one BIG WIN and
// play one `big` fanfare (the watcher merges them). A round at 5.00 back on 7.50 adds a `bet` (500) and a `win` (750)
// entry to the chip ledger, in that order. Amounts are in cents. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/storerounds.cjs   (about 10 seconds)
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
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    report.banger = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__sfxLog = [];
      // two 10x rounds in the same tick: the watcher merges them, so the player sees one announcement (a timer-spaced pair is
      // not reliable on a busy page, and a second big win more than 300 ms later is allowed to announce again)
      S.placeBet(500); S.payout(5000); S.finishRound();   // 10x
      S.placeBet(500); S.payout(5000); S.finishRound();   // 10x, the same tick
      await wait(1500);
      const big = window.__sfxLog.filter((c) => c.name === 'big').length;
      const banners = [...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === 'BIG WIN').length;
      return { bigCalls: big, banners };
    });
    report.ledger = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(1500); // let the banner from the rounds above finish
      const before = S.getState().history.length;
      S.placeBet(500); S.payout(750); S.finishRound();
      const added = S.getState().history.slice(before).map((e) => ({ k: e.k, a: e.a }));
      return added;
    });
    const lastTwo = report.ledger.slice(-2);
    report.ok = report.banger.bigCalls === 1 && report.banger.banners === 1
      && lastTwo.length === 2 && lastTwo[0].k === 'bet' && lastTwo[0].a === 500 && lastTwo[1].k === 'win' && lastTwo[1].a === 750
      && report.errors.length === 0;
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
