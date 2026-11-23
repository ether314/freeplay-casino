// Plays a few rounds on each game in a headless browser and reports page errors. Serves the repo on a free port for the run only.
// Usage: GAMES=dice,keno,slots node tools/playtest/smoke.cjs     (needs Playwright with Chromium: npm i -g playwright)
//   GAMES=all        every game in the lobby (the ids are read from the lobby's tiles, so the list is never stale)
//   SMOKE_JOBS=6     how many games to play at once (default 1). Each game runs in its own browser context.
//   SMOKE_STRICT=1   exit with code 1 if any game reports an error (default: always exit 0; read the report)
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
const GAMES = (process.env.GAMES || '').split(',');
const JOBS = Math.max(1, Number(process.env.SMOKE_JOBS) || 1);
const STRICT = process.env.SMOKE_STRICT === '1';
const ACTIONS = ['Spin', 'Roll', 'Race', 'Flip', 'Deal', 'Drop', 'Buy card', 'Play', 'Start', 'Bet', 'Quick pick', 'Reveal all'];

// Every game the lobby shows, in lobby order.
async function lobbyIds(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  await page.close();
  return ids;
}

async function playOne(browser, base, id) {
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
  await page.close();
  return { clicks, errors: errors.length ? errors.slice(0, 3) : 'none' };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = {};
  try {
    const ids = GAMES.length === 1 && GAMES[0] === 'all' ? await lobbyIds(browser, base) : GAMES;
    const queue = [...ids];
    const results = {};
    const worker = async () => {
      while (queue.length) {
        const id = queue.shift();
        try {
          results[id] = await playOne(browser, base, id);
        } catch (e) {
          results[id] = { clicks: 0, errors: ['fatal: ' + e.message] };
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    for (const id of ids) report[id] = results[id]; // report in the order asked for, whatever order the games finished in
  } catch (e) {
    report.fatal = e.message;
  } finally {
    await browser.close();
    server.close();
    console.log(JSON.stringify(report, null, 1));
    const failed = report.fatal || Object.values(report).some((r) => r && r.errors && r.errors !== 'none');
    if (STRICT && failed) process.exitCode = 1;
  }
});
