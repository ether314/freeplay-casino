// Gem Catch's field with a gem falling (art lane, 2026-11-25). The layout audit's screenshots show the start card, which covers the field. This check
// presses Start, waits until a gem falls (`.gc-item img`), and screenshots the field at 390 px (2x). It proves the round runs: a falling
// item is drawn on the field.
//
// Usage: node tools/playtest/catch-start.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/catch-start-390.png. Exit 0 when a falling item shows.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'catch-start-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/catch', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    // gems fall from the top at random; wait until one shows, then take the picture
    await page.waitForFunction(() => document.querySelectorAll('.gc-item img').length > 0, null, { timeout: 15000 });
    await page.waitForTimeout(250);
    const shown = await page.locator('.gc-item img').count();
    console.log(`falling items: ${shown}`);
    await page.evaluate(() => {
      const g = document.querySelector('.gc-field');
      if (g) g.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(150);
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
