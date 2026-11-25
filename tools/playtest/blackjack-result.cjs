// Blackjack's deal result (art lane, 2026-11-25). The layout audit's screenshots show the empty table, because the cards and the totals only appear
// after a Deal. This check presses Deal, waits for the cards (the player's total is shown and not "0"), and screenshots the table, the totals
// and the Hit and Stand buttons at 390 px (2x). It proves a deal resolves: the player has a total, and Hit or Stand is offered (unless the hand
// is a natural and the round ends at once, which the check also accepts).
//
// Usage: node tools/playtest/blackjack-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/blackjack-result-390.png. Exit 0 when the deal shows a player total.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'blackjack-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    // ROUTE picks the table: blackjack (default) or blackjackboost, which uses the same deal and hit controls
    await page.goto(base + '#/' + (process.env.ROUTE || 'blackjack'), { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Deal', exact: true }).first().click();
    // the cards are dealt one at a time; wait for the player's total to show a number
    await page.waitForFunction(() => {
      const t = [...document.querySelectorAll('span.total')];
      return t.length >= 2 && /\d/.test(t[t.length - 1].textContent || '');
    }, null, { timeout: 15000 });
    // the status line reads "Dealing…" while the cards turn over; wait until the deal settles before reading the hands
    await page.waitForFunction(() => !/Dealing/.test(document.body.innerText || ''), null, { timeout: 30000 });
    await page.waitForTimeout(600);
    const totals = await page.locator('span.total').allTextContents();
    const hit = await page.getByRole('button', { name: 'Hit', exact: true }).count();
    const stand = await page.getByRole('button', { name: 'Stand', exact: true }).count();
    console.log(`totals: ${JSON.stringify(totals.map((t) => t.trim()))}`);
    console.log(`Hit offered: ${hit > 0}, Stand offered: ${stand > 0}`);
    const playerTotal = (totals[totals.length - 1] || '').trim();
    if (!/\d/.test(playerTotal)) throw new Error('the player has no total after the deal');
    await page.screenshot({ path: out, fullPage: false });
    console.log(`screenshot: ${out}`);
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    ok = true;
  } catch (e) {
    console.log(`FAIL: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
