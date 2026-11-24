// Checks a round that both raises the level and unlocks an achievement plays each cue once: the level-up fanfare (the `win` call the
// Your numbers page makes when its level number rises) and the achievement chime. The page starts at 24 XP, one short of level 2, and the
// round adds one XP. Serves the repo on a free port for the run only. Usage: node tools/playtest/levelchime.cjs   (about 10 seconds)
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
    await page.addInitScript(() => {
      window.__sfxLog = [];
      localStorage.setItem('freeplay.v1', JSON.stringify({ xp: 24 }));
    });
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // open Your numbers, where the level is shown; a dispatched click (a pointer click waits in Playwright's stability check here)
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Your numbers').click());
    await page.waitForTimeout(1000);
    report.before = await page.evaluate(async () => (await import('/js/store.js')).getState().xp);
    report.result = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(300);
      window.__sfxLog = [];
      S.placeBet(500); S.payout(750); S.finishRound();
      await wait(1800);
      const names = window.__sfxLog.map((c) => c.name);
      return { win: names.filter((n) => n === 'win').length, chime: names.filter((n) => n === 'chime').length, xp: S.getState().xp };
    });
    const r = report.result;
    report.ok = r.win === 1 && r.chime === 1 && report.errors.length === 0;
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
