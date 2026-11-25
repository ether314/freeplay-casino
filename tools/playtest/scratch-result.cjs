// Scratch Card's revealed grid (art lane, 2026-11-25). The layout audit's screenshots show the foil before a card is bought. This check adds a chip, buys a
// card, presses Reveal all (the foil lifts from every cell), waits for the message to change, and screenshots the revealed grid at 390 px (2x). It proves a
// card resolves: the foil is gone from every cell and the outcome line is written.
//
// Usage: node tools/playtest/scratch-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/scratch-result-390.png. Exit 0 when the card is revealed and a message is written.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'scratch-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/scratch', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Buy card', exact: true }).first().click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Reveal all', exact: true }).first().click();
    // the foil lifts from every cell; the message then names the outcome
    await page.waitForFunction(() => document.querySelectorAll('.sc-foil:not(.gone)').length === 0, null, { timeout: 15000 });
    await page.waitForTimeout(800);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const foils = await page.locator('.sc-foil:not(.gone)').count();
    console.log(`foil left: ${foils}`);
    console.log(`result line: "${msg}"`);
    if (foils > 0) throw new Error(`${foils} cells still under foil`);
    if (!msg || /Buy a card|Scratch the foil/.test(msg)) throw new Error('the card did not write a result line');
    await page.evaluate(() => {
      const g = document.querySelector('.sc-grid');
      if (g) g.scrollIntoView({ block: 'center' });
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
