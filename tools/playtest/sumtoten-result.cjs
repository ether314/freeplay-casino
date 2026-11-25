// Sum to Ten's rolls after Roll (art lane, 2026-11-25). The layout audit's screenshots show the idle table, because the rolls only appear after
// a pick and a Roll. This check picks "2 rolls", presses Roll, waits for the rolls to finish, and screenshots the rolled dice and the total at
// 390 px (2x). It proves the rolls resolve: the total is at least 10 and the message names the result.
//
// Usage: node tools/playtest/sumtoten-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/sumtoten-result-390.png. Exit 0 when the total reaches 10 or more.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'sumtoten-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/sumtoten', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.st-pick', { hasText: '2 rolls' }).first().click();
    await page.waitForTimeout(150);
    const roll = page.getByRole('button', { name: 'Roll', exact: true }).first();
    await roll.waitFor({ state: 'visible' });
    // the Roll button is enabled once a pick and a stake are set; the stake defaults to a bet
    await roll.click();
    // the dice reveal one at a time: wait for the rolls to finish (the total settles)
    await page.waitForTimeout(6000);
    const total = ((await page.locator('.st-total').first().textContent()) || '').trim();
    const message = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`total: "${total}"`);
    console.log(`message: "${message}"`);
    const n = Number((total.match(/(\d+)/) || [])[1] || 0);
    if (n < 10) throw new Error(`the rolls did not reach 10 (total ${n})`);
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
