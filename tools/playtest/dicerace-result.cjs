// Dice Race's race result (art lane, 2026-11-25). The layout audit's screenshots show the lanes before a race. This check picks a side, adds a chip,
// presses Race, waits for the result line to name who reached 10 first ("... reached 10 first."), centres the race and screenshots it at 390 px (2x).
// It proves a race resolves: the result line names the first to 10. The base game only; dicerace-boost.cjs covers the boost.
//
// Usage: node tools/playtest/dicerace-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; under a minute)
//        the screenshot goes to outFile, default <tmp>/dicerace-result-390.png. Exit 0 when a result line names the first to 10.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'dicerace-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/dicerace', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.dr-pick').first().click();
    await page.waitForTimeout(150);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Race', exact: true }).first().click();
    // the lanes race while the message reads "Racing…"; the result names the first to reach 10
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && /reached 10 first/.test(m.textContent || '');
    }, null, { timeout: 60000 });
    // a win plays a coin shower over the pick buttons and the header for about eight seconds; wait for it to clear before the shot
    await page.waitForTimeout(8500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const totals = await page.locator('.dr-total').allTextContents();
    console.log(`totals: ${JSON.stringify(totals.map((t) => t.trim()))}`);
    console.log(`result line: "${msg}"`);
    if (!/reached 10 first/.test(msg)) throw new Error('the race did not name the first to 10');
    await page.evaluate(() => {
      const r = document.querySelector('.dr-race');
      if (r) r.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(250);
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
