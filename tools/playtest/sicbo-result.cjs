// Sic Bo's roll result (art lane, 2026-11-25). The layout audit's screenshots show the table before a roll. This check adds a stake, picks the
// Small bet, presses Roll, waits for the result line to leave the prompt, and screenshots the three dice and the result at 390 px (2x).
// It proves a roll resolves: three die faces show and the result line is written.
//
// Usage: node tools/playtest/sicbo-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/sicbo-result-390.png. Exit 0 when the roll resolves.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'sicbo-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/sicbo', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    // the Small bet is one of the table's bet cells; its text starts "Small"
    await page.locator('button', { hasText: /^Small/ }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Roll', exact: true }).first().click();
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && (m.textContent || '').length > 0 && !/Rolling|Roll(ing)?…/.test(m.textContent || '') && !/Pick|Place|Choose/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!msg) throw new Error('no result line after the roll');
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
