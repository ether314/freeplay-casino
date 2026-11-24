// Low-balance message: a bet bigger than the balance must show "Not enough ₿ for that bet." and no "dollar" anywhere in the message.
// The page audits only see screens as they render, and this message shows only on a bet the balance cannot cover, so no screen
// check reaches it. For each route the balance is cut to 200 (₿2.00; the balance is in cents, the stake is ₿5.00, and the minimum
// bet is ₿1.00), by taking the difference through the store's own placeBet (a hand-written state is refilled on reload, so it is not
// used), the first button that places a bet is pressed, and the toast it raises is read. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/low-balance-toast.cjs                 (twodice, pickbox and lucky5)
//        GAMES=twodice,dice node tools/playtest/low-balance-toast.cjs
//        exit 0 when every route shows the message; exit 1 on a miss; exit 2 when the run itself fails.
// Needs Playwright with Chromium (the same as tools/playtest/smoke.cjs). About ten seconds per route.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const KEY = 'freeplay.v1';
const EXPECT = 'Not enough ₿ for that bet.';
const BET_BUTTONS = ['Roll', 'Deal', 'Spin', 'Flip', 'Start', 'Drop', 'Race', 'Play', 'Bet'];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const GAMES = (process.env.GAMES || 'twodice,pickbox,lucky5').split(',').map((s) => s.trim()).filter(Boolean);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  let code = 0;
  let browser;
  try {
    browser = await chromium.launch({ args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const lines = [];
    for (const id of GAMES) {
      // take the balance down to 200 with the store's own bet call (it saves a complete state; the balance starts at 10000)
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      await page.evaluate(async (key) => {
        const store = await import('/js/store.js');
        const raw = localStorage.getItem(key);
        const cur = raw ? JSON.parse(raw).balance : 10000;
        if (cur > 200) store.placeBet(cur - 200);
      }, KEY);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(800);
      const balance = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).balance, KEY);
      if (balance !== 200) { lines.push(`FAIL ${id}: the balance is ${balance}, not 200 (the daily top-up ran)`); code = Math.max(code, 1); continue; }

      let pressed = null;
      for (const label of BET_BUTTONS) {
        const btn = page.locator('.game button', { hasText: new RegExp(`^\\s*${label}\\s*$`) }).first();
        if (await btn.count() && await btn.isVisible() && await btn.isEnabled()) { pressed = label; break; }
      }
      if (!pressed) { lines.push(`FAIL ${id}: no bet button found (tried ${BET_BUTTONS.join(', ')})`); code = Math.max(code, 1); continue; }
      await page.locator('.game button', { hasText: new RegExp(`^\\s*${pressed}\\s*$`) }).first().click();

      let texts = [];
      try {
        await page.waitForFunction(() => document.querySelectorAll('.toast').length > 0, null, { timeout: 2000 });
        texts = await page.locator('.toast').allTextContents();
      } catch {
        texts = [];
      }
      const hit = texts.find((t) => t.trim() === EXPECT);
      if (hit && !/dollar/i.test(hit)) {
        lines.push(`ok   ${id}: "${EXPECT}" after ${pressed}`);
      } else {
        lines.push(`FAIL ${id}: after ${pressed} the message was ${texts.length ? texts.map((t) => `"${t}"`).join(', ') : 'missing'}, not "${EXPECT}"`);
        code = Math.max(code, 1);
      }
      await page.waitForTimeout(2900); // let the toast clear before the next route
    }
    lines.forEach((l) => console.log(l));
    console.log(code ? 'LOW BALANCE: a route did not show the message' : `LOW BALANCE: clean (${GAMES.length} routes)`);
  } catch (e) {
    console.error('LOW BALANCE failed to run: ' + e.message);
    code = 2;
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(code);
  }
});
