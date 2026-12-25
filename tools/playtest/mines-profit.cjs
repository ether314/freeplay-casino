// Mines and Mines Boost: after a safe pick, a round that busts shows the stake lost on the Profit card (a minus sign and the loss tone), not the pre-mine profit.
// A cash-out keeps the plus sign, and the next round starts the card again at zero profit. Desktop width, both routes.
//
// Usage: node tools/playtest/mines-profit.cjs [routeId ...]     (default routes: mines and minesboost)
// Run it from the repo root. Needs Playwright with Chromium. A round can hit a mine on its first pick, so it starts again (up to ten tries).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const routes = process.argv.slice(2);
if (!routes.length) routes.push('mines', 'minesboost');
const CASH_TRIES = 10;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failures = 0;
  const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
  const profit = (page) => page.evaluate(() => {
    const el = document.querySelector('.mn-profit');
    return { text: el?.textContent || '', lose: !!el?.classList.contains('lose') };
  });
  const message = (page) => page.evaluate(() => document.querySelector('.dice-message')?.className || '');

  // Starts a round on a fresh page and clicks cells in order until `stopWhen` says so.
  async function round(route, stopWhen) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForSelector('.mn-cell');
    const bet = (await page.locator('.bet-amount').textContent()).trim();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(200);
    let safe = 0;
    for (let i = 0; i < 25; i++) {
      const cells = page.locator('.mn-cell');
      if (await cells.nth(i).isDisabled()) break;
      await cells.nth(i).click();
      await page.waitForTimeout(160);
      const cls = await message(page);
      if (cls.includes('lose')) return { page, ctx, bet, safe, lost: true };
      safe++;
      if (stopWhen && stopWhen(safe)) return { page, ctx, bet, safe, lost: false };
    }
    return { page, ctx, bet, safe, lost: false };
  }

  for (const route of routes) {
    const tag = `${route} at 1280 px`;
    // a round that busts after at least one safe pick (a mine on the first pick starts it again)
    let bust = null;
    for (let t = 0; t < CASH_TRIES && !bust; t++) {
      const r = await round(route, null);
      if (r.lost && r.safe >= 1) bust = r; else await r.ctx.close();
    }
    if (!bust) { check(false, `${tag}: no bust after a safe pick in ${CASH_TRIES} tries`); continue; }
    {
      const { page, ctx, bet, safe } = bust;
      const p = await profit(page);
      check(p.text === '−' + bet, `${tag}: after a bust on pick ${safe + 1}, the Profit card reads "${p.text}" (the stake lost is ${bet})`);
      check(p.lose, `${tag}: the Profit card has the loss tone after a bust`);
      // the card stays on the loss until the next round starts
      await page.waitForTimeout(300);
      const again = await profit(page);
      check(again.text === p.text && again.lose, `${tag}: the Profit card still shows the loss a moment later`);
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.waitForTimeout(200);
      const fresh = await profit(page);
      check(fresh.text.startsWith('+') && !fresh.lose, `${tag}: the next round starts the Profit card at zero profit ("${fresh.text}")`);
      await ctx.close();
    }
    // a round cashed out after a safe pick keeps the plus sign
    let cash = null;
    for (let t = 0; t < CASH_TRIES && !cash; t++) {
      const r = await round(route, (n) => n >= 1);
      if (!r.lost && r.safe >= 1) cash = r; else await r.ctx.close();
    }
    if (!cash) { check(false, `${tag}: no cash-out round in ${CASH_TRIES} tries`); continue; }
    await cash.page.getByRole('button', { name: 'Cash out', exact: true }).click();
    await cash.page.waitForTimeout(400);
    const c = await profit(cash.page);
    check(c.text.startsWith('+') && !c.lose, `${tag}: a cash-out after a safe pick reads "${c.text}" with a plus sign`);
    await cash.ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
});
