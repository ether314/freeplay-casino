// Pachinko's ball result (art lane, 2026-11-25). The layout audit's screenshots show the empty board, because a ball counts only once it falls
// into a bin. This check presses "Drop a ball" (it is enabled on the board's canvas tap), waits for the landed count to rise above 0, and
// screenshots the board and the bin counts at 390 px (2x). It proves a ball lands: the "Balls landed" count is at least 1.
//
// Usage: node tools/playtest/pachinko-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; about ten seconds)
//        the screenshot goes to outFile, default <tmp>/pachinko-result-390.png. Exit 0 when a ball has landed.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'pachinko-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/pachinko', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // the drop is ignored until the physics engine is ready; the Drop button is enabled once it is
    const drop = page.getByRole('button', { name: 'Drop a ball', exact: true }).first();
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop a ball');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    await drop.click();
    // the ball falls through the pegs and counts once it reaches a bin: the score element (gs-score) rises to 1
    await page.waitForFunction(() => {
      const el = document.querySelector('.gs-score');
      return el && Number((el.textContent || '0').trim()) >= 1;
    }, null, { timeout: 40000 });
    await page.waitForTimeout(500);
    const landed = ((await page.locator('.gs-score').first().textContent()) || '').trim();
    console.log(`balls landed: ${landed}`);
    if (!(Number(landed) >= 1)) throw new Error('no ball has landed in a bin');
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
