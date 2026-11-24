// Checks a big win is announced once: a round that returns ten times the stake shows BIG WIN, and one returning thirty times shows
// MEGA WIN; each plays one `big` fanfare and shows one banner. The round goes through the store (placeBet, payout, finishRound), as a
// real round does. Serves the repo on a free port for the run only. Usage: node tools/playtest/bigwin.cjs   (about 15 seconds)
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
  const report = { rounds: {}, errors: [] };
  try {
    for (const [mult, title] of [[10, 'BIG WIN'], [30, 'MEGA WIN']]) {
      // REDUCED_MOTION=1 runs the same rounds with the reduce preference: the banner and its fanfare are still due
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: process.env.REDUCED_MOTION === '1' ? 'reduce' : 'no-preference' });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(e.message));
      await page.addInitScript(() => { window.__sfxLog = []; });
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      report.rounds[title] = await page.evaluate(async ([m, t]) => {
        const S = await import('/js/store.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        window.__sfxLog = [];
        // amounts are in cents: a bet of 500 is 5.00, and the watcher reads a return of m times it
        S.placeBet(500);
        S.payout(500 * m);
        S.finishRound();
        await wait(1500);
        const bigCalls = window.__sfxLog.filter((c) => c.name === 'big').length;
        const banners = [...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === t).length;
        return { bigCalls, banners };
      }, [mult, title]);
      await context.close();
    }
    report.ok = Object.entries(report.rounds).every(([, r]) => r.bigCalls === 1 && r.banners === 1) && report.errors.length === 0;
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
