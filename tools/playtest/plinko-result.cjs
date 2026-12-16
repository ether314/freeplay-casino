// Plinko's drop result (art lane, 2026-11-25). The layout audit's screenshots show the empty board, because the landed bin is named only after a
// drop and the ball's fall. This check presses Bet (the stake starts at 5 tokens), waits for the result line to name the bin's multiplier (it reads "...×"),
// and screenshots the board and the landed bin at 390 px (2x). It proves a drop resolves: the result names a multiplier.
//
// Usage: node tools/playtest/plinko-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/plinko-result-390.png. Exit 0 when the drop lands in a bin.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'plinko-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/plinko', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // since 2026-12-14 the board has a bet amount (it starts at 5 tokens) and a Bet button in place of the chips and Drop
    await page.getByRole('button', { name: 'Bet', exact: true }).first().click();
    // the ball falls through the pegs; the result line names the bin's multiplier once it lands ("...×")
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && /\d×/.test(m.textContent || '') && !/Dropping/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!/\d×/.test(msg)) throw new Error('the drop did not land in a bin');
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
