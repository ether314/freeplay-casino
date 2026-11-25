// Baccarat's result after a deal (art lane, 2026-11-25). The layout audit's screenshots show the empty felt, because the hands only show after a
// Deal. This check bets Banker (a bet side, the bac-banker zone), presses Deal, waits for the result line to name the winner (Player, Banker or
// Tie), and screenshots the two hands and the result at 390 px (2x). It proves a deal resolves: the result names a winner.
//
// Usage: node tools/playtest/baccarat-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/baccarat-result-390.png. Exit 0 when the deal names a winner.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'baccarat-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/baccarat', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.locator('button.bac-banker').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Deal', exact: true }).first().click();
    // the hands are dealt, then the result line names the winner (Player, Banker or Tie)
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      return /(Player|Banker|Tie)/i.test(t) && !/Dealing|Pick a bet/i.test(t);
    }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!/(Player|Banker|Tie)/i.test(msg)) throw new Error('the deal did not name a winner');
    // the page scrolls to the Deal, which leaves the upper hand under the sticky header; scroll back so both hands show
    await page.evaluate(() => window.scrollBy(0, -220));
    await page.waitForTimeout(200);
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
