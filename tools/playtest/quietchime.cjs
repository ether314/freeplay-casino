// Checks that quiet toasts silence the achievement chime: a round that unlocks an achievement plays one `chime` (the toast's) with
// the setting off, and none with quiet toasts on. Each case runs in a fresh page. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/quietchime.cjs   (about 15 seconds)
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
  const report = { cases: {}, errors: [] };
  try {
    for (const [label, quiet] of [['quietOff', false], ['quietOn', true]]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => report.errors.push(e.message));
      await page.addInitScript(() => { window.__sfxLog = []; });
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      report.cases[label] = await page.evaluate(async (q) => {
        const S = await import('/js/store.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        S.setSetting('quietToasts', q);
        await wait(200);
        window.__sfxLog = [];
        S.placeBet(500); S.payout(750); S.finishRound(); // a first round unlocks an early achievement
        await wait(1500);
        const toasts = [...document.querySelectorAll('.toast')].filter((t) => /Achievement unlocked/.test(t.textContent)).length;
        return { chimes: window.__sfxLog.filter((c) => c.name === 'chime').length, achievementToasts: toasts };
      }, quiet);
      await page.close();
    }
    const off = report.cases.quietOff, on = report.cases.quietOn;
    // two unlocks in one round share one chime (the watcher dedupes within 800 ms); quiet toasts give none
    report.ok = off.achievementToasts >= 1 && off.chimes === 1 && on.achievementToasts === 0 && on.chimes === 0 && report.errors.length === 0;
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
