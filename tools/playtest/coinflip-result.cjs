// Coin Flip's landed face (art lane, 2026-11-25). The layout audit's screenshots show the coin before a flip, always the heads side. This check adds a chip,
// presses Flip, waits for the result line to name the landed side ("Heads." / "Tails." or "It landed …"), lets the coin settle, and screenshots it at 390 px
// (2x). It proves a flip resolves: the result names the side that landed.
//
// Usage: node tools/playtest/coinflip-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/coinflip-result-390.png. Exit 0 when the result names the landed side.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'coinflip-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/coinflip', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Flip', exact: true }).first().click();
    // the coin turns while the line reads "Flipping…"; the result names the side that landed
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && /\b(Heads|Tails|heads|tails)\b/.test(m.textContent || '') && !/Flipping/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    // the coin settles on the landed face after its turn
    await page.waitForTimeout(1200);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!/\b(Heads|Tails|heads|tails)\b/.test(msg)) throw new Error('the flip did not name the landed side');
    await page.evaluate(() => {
      const c = document.querySelector('.coin3d');
      if (c) c.scrollIntoView({ block: 'center' });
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
