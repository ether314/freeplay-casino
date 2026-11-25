// Roulette's spin result (art lane, 2026-11-25). The layout audit's screenshots show the wheel before a spin, and the result only shows after
// a bet and a Spin. This check places a red bet, presses Spin, waits for the result (the result line stops reading "…"), and screenshots the
// wheel and the result at 390 px (2x). It proves a spin resolves: a number shows on the result line.
//
// Usage: node tools/playtest/roulette-spin-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/roulette-spin-result-390.png. Exit 0 when the spin resolves to a number.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'roulette-spin-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/roulette', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await page.locator('button.spot[data-key="red"]').first().click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Spin', exact: true }).first().click();
    // the wheel turns, then the result line shows the number (it reads "…" until then)
    await page.waitForFunction(() => {
      const r = document.querySelector('.rl-result');
      return r && /\d/.test(r.textContent || '') && !/…/.test(r.textContent || '');
    }, null, { timeout: 30000 });
    await page.waitForTimeout(700);
    const result = ((await page.locator('.rl-result').first().textContent()) || '').trim();
    const msg = ((await page.locator('.rl-msg').first().textContent()) || '').trim();
    console.log(`result: "${result}"`);
    console.log(`message: "${msg}"`);
    // bring the wheel and the result into the frame (the page scrolls to the table after a spin)
    await page.locator('.rl-result').first().scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -220));
    await page.waitForTimeout(300);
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
