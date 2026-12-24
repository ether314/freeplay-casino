// Plays a few rounds on each game in a headless browser and reports page errors. Serves the repo on a free port for the run only.
// Usage: GAMES=dice,keno,slots node tools/playtest/smoke.cjs     (needs Playwright with Chromium: npm i -g playwright)
//   GAMES=all         every route in the lobby (the ids are read from the lobby's tiles, so the list is never stale)
//   SMOKE_JOBS=6      how many routes to play at once (default 1). Each route runs in its own browser context.
//   SMOKE_STRICT=1    exit with code 1 if any route reports an error (default: exit 0 and read the report)
//   PROGRESS=<file>   also append one JSON line per finished route, which survives a kill and shows how far a run is
// The report prints only when the whole run ends, so a run that is killed prints nothing. One route takes about a minute;
// with SMOKE_JOBS=12 the whole lobby (142 routes) takes about six minutes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
// Play under the headers the hosted site sends (firebase.json), its security policy among them: a picture or a script the policy refuses is then an error here,
// and not a blank card after a deploy (every card picture was blocked this way until 2026-12-24). nginx.conf must send the same policy.
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
if (!fs.readFileSync(path.join(ROOT, 'nginx.conf'), 'utf8').includes(HEADERS['Content-Security-Policy'])) {
  console.error('nginx.conf and firebase.json send different Content-Security-Policy headers');
  process.exit(1);
}
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const GAMES = (process.env.GAMES || '').split(',').filter(Boolean);
if (!GAMES.length) {
  // without this, an unset GAMES "tested" one empty route and reported no errors
  console.error('Set GAMES to a comma-separated list of route ids, for example GAMES=dice,keno,slots, or GAMES=all for every route');
  process.exit(2);
}
const PROGRESS = process.env.PROGRESS;
const JOBS = Math.max(1, Number(process.env.SMOKE_JOBS) || 1);
const STRICT = process.env.SMOKE_STRICT === '1';
const ACTIONS = ['Spin', 'Roll', 'Race', 'Flip', 'Deal', 'Drop', 'Buy card', 'Play', 'Start', 'Bet', 'Quick pick', 'Reveal all', 'Rip pack', 'Flip'];

// Every route the lobby shows, in lobby order.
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
    // the lobby ('' is #/) is always checked: a lobby that throws shows no tiles, and the game routes would not notice
    const ids = ['', ...(GAMES.length === 1 && GAMES[0] === 'all' ? await lobbyIds(browser, base) : GAMES)];
    const queue = [...ids];
    const results = {};
    // one browser per route: a browser or page that dies in a long run at six or more jobs made every later route
    // fail with "browser has been closed" (art lane queue 67 b), though each of those routes passes alone
    const worker = async () => {
      while (queue.length) {
        const id = queue.shift();
        const own = await chromium.launch();
        try {
          results[id] = await playOne(own, base, id);
        } catch (e) {
          results[id] = { clicks: 0, errors: ['fatal: ' + e.message] };
        } finally {
          await own.close().catch(() => {});
        }
        if (PROGRESS) fs.appendFileSync(PROGRESS, JSON.stringify({ id, ...results[id] }) + '\n');
      }
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, worker));
    for (const id of ids) report[id] = results[id]; // report in the order asked for, whatever order the routes finished in
  } catch (e) {
    report.fatal = e.message;
  } finally {
    await browser.close();
    server.close();
    console.log(JSON.stringify(report, null, 1));
    const failed = report.fatal || Object.values(report).some((r) => r && r.errors && r.errors !== 'none');
    if (STRICT && failed) process.exitCode = 1;
    // the server keeps keep-alive sockets open, so the process would not end after the report; end it here (round-forty-three NA)
    server.closeAllConnections?.();
    setImmediate(() => process.exit());
  }
});
