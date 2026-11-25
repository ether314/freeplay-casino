// Two From the Bag's draw (art lane, 2026-11-25). The layout audit's screenshots show the two "?" draw slots before a draw. This check picks a call, adds a
// chip, presses Draw, waits for the result line to leave "Drawing…" and "chosen", lets the balls land, and screenshots the balls and the result at 390 px
// (2x). It proves a draw resolves: the outcome is written.
//
// Usage: node tools/playtest/twobag-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/twobag-result-390.png. Exit 0 when the deal writes a result line.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'twobag-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/twobag', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.locator('button.tb-pick').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Draw', exact: true }).first().click();
    // the cards turn over, then the spread's outcome is written; "Dealing…" and the prompt are not results
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      return t && !/Drawing|chosen|Pick/.test(t);
    }, null, { timeout: 30000 });
    // a win plays a coin shower over the page for about eight seconds; wait for it to clear before the shot
    await page.waitForTimeout(8500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const cards = await page.locator('.tb-ball, .ball, .tb-slot').count();
    console.log(`balls shown: ${cards}`);
    console.log(`result line: "${msg}"`);
    if (!msg || /Drawing|chosen|Pick/.test(msg)) throw new Error('the draw did not write a result line');
    await page.evaluate(() => {
      const r = document.querySelector('.dice-message');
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
