// Plays a few rounds on each game in a headless browser and reports page errors. Serves the repo on a free port for the run only.
// Usage: GAMES=dice,keno,slots node tools/playtest/smoke.cjs     (needs Playwright with Chromium: npm i -g playwright)
// The report prints only when the whole run ends (about a minute per route), so a run that is killed prints nothing.
// Set PROGRESS=<file> to also append one JSON line per finished route, which survives a kill and shows how far a run is.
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
const GAMES = (process.env.GAMES || '').split(',').filter(Boolean);
if (!GAMES.length) {
  // without this, an unset GAMES "tested" one empty route and reported no errors
  console.error('Set GAMES to a comma-separated list of route ids, for example GAMES=dice,keno,slots');
  process.exit(2);
}
const PROGRESS = process.env.PROGRESS;
const ACTIONS = ['Spin', 'Roll', 'Race', 'Flip', 'Deal', 'Drop', 'Buy card', 'Play', 'Start', 'Bet', 'Quick pick', 'Reveal all'];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = {};
  try {
    for (const id of GAMES) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(700);
      let clicks = 0;
      for (let round = 0; round < 6; round++) {
        await page.locator('.chip.c500').first().click({ timeout: 1500 }).catch(() => {});
        if (id === 'keno') await page.locator('button', { hasText: 'Quick pick' }).first().click({ timeout: 1500 }).catch(() => {});
        for (const label of ACTIONS) {
          const btn = page.locator('button', { hasText: new RegExp('^\\s*' + label + '\\s*$', 'i') }).filter({ hasNot: page.locator('[disabled]') }).first();
          const enabled = await btn.isEnabled({ timeout: 300 }).catch(() => false);
          const visible = await btn.isVisible({ timeout: 300 }).catch(() => false);
          if (enabled && visible) { await btn.click({ timeout: 1500 }).catch(() => {}); clicks++; break; }
        }
        if (id === 'mines') for (let c = 0; c < 4; c++) await page.locator('.mn-cell:not([disabled])').nth(c).click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(id === 'slots' || id === 'slotsboost' || id === 'vaultboost' || id === 'vaultrush' ? 2500 : 1500);
      }
      report[id] = { clicks, errors: errors.length ? errors.slice(0, 3) : 'none' };
      if (PROGRESS) fs.appendFileSync(PROGRESS, JSON.stringify({ id, ...report[id] }) + '\n');
      await page.close();
    }
  } catch (e) {
    report.fatal = e.message;
  } finally {
    await browser.close();
    server.close();
    console.log(JSON.stringify(report, null, 1));
  }
});
