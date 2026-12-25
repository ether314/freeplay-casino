// Free mini-games with a purse under ₿1.00 (casino empty-purse handling, 2026-12-25). The nine mini-games stake nothing, so a purse under
// MIN_BET must not stop their Start button: the 'broke' lock is not shown. A break the player asked for still closes them, with the
// 'You are on a break' dialog. For each game this check opens a fresh browser profile and presses Start twice: once with a purse of ₿0.50 (50 cents,
// under MIN_BET; no dialog may show, and the round must start) and once during a break set through the page's storage event (the break dialog must show).
//
// Usage: node tools/playtest/minigames-broke.cjs     (any working directory; needs Playwright with Chromium; about a minute)
// Exit 0 when every game holds both checks, 1 otherwise.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const KEY = 'freeplay.v1';
const GAMES = ['catch', 'dig', 'echo', 'lockpick', 'memory', 'reaction', 'stack', 'strike', 'whack'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// Opens a game on a fresh profile with `save` as the stored wallet, after the app has loaded once (so the seed is read on reload).
async function openGame(browser, base, id, save) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(base, { waitUntil: 'load' });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(save)]);
  await page.reload({ waitUntil: 'load' });
  await page.evaluate((h) => { location.hash = h; }, '#/' + id);
  await page.waitForTimeout(1200);
  return { context, page, errors };
}

// Writes a new wallet and fires the storage event the page listens for, as another tab would.
async function reseed(page, save) {
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k, v);
    window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: v }));
  }, [KEY, JSON.stringify(save)]);
}

const dialogShown = (page, title) => page.getByText(title, { exact: true }).count().then((n) => n > 0);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const id of GAMES) {
      // A purse of 50 cents (balance 50 in the store's cents, under MIN_BET 100) must not block Start: no broke dialog may open
      // and the round must start, so the start overlay hides.
      const low = await openGame(browser, base, id, { balance: 50 });
      try {
        await low.page.getByRole('button', { name: 'Start', exact: true }).first().click({ timeout: 8000 });
        await low.page.waitForTimeout(800);
        const broke = await dialogShown(low.page, 'Out of crypto tokens');
        if (broke) throw new Error('the broke dialog opened on Start');
        const started = await low.page.waitForFunction(() => {
          const o = document.querySelector('.mg-overlay');
          return !!o && o.hidden;
        }, null, { timeout: 6000 }).then(() => true, () => false);
        if (!started) throw new Error('the round did not start: the start overlay is still open');
        if (low.errors.length) throw new Error(`page errors: ${low.errors.slice(0, 2).join('; ')}`);
        console.log(`ok   ${id}: round starts on Start with a ₿0.50 purse, no broke dialog`);
      } catch (e) {
        failed += 1;
        console.log(`FAIL ${id} (low purse): ${e.message}`);
      } finally {
        await low.context.close();
      }

      // A break still closes the game.
      const brk = await openGame(browser, base, id, { balance: 1000 });
      try {
        await reseed(brk.page, { balance: 1000, breakUntil: Date.now() + 600000 });
        await brk.page.waitForTimeout(300);
        await brk.page.getByRole('button', { name: 'Start', exact: true }).first().click({ timeout: 8000 });
        await brk.page.waitForTimeout(800);
        const onBreak = await dialogShown(brk.page, 'You are on a break');
        if (!onBreak) throw new Error('the break dialog did not open on Start');
        if (brk.errors.length) throw new Error(`page errors: ${brk.errors.slice(0, 2).join('; ')}`);
        console.log(`ok   ${id}: Start during a break shows the break dialog`);
      } catch (e) {
        failed += 1;
        console.log(`FAIL ${id} (break): ${e.message}`);
      } finally {
        await brk.context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
    console.log(failed ? `${failed} check(s) failed` : `all ${GAMES.length} games hold both checks`);
    process.exit(failed ? 1 : 0);
  }
});
