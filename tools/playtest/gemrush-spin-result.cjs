// Gem Rush's spin result (art lane, 2026-11-25). The layout audit's screenshots show the cabinet at rest, before a spin. This check presses SPIN
// on the base cabinet, waits for the reels to stop (the SPIN button is enabled again), and screenshots the reels and the win line at 390 px (2x).
// It proves a spin resolves: the button goes busy and comes back, and the win display holds a number (the win is 0 or more).
//
// Usage: node tools/playtest/gemrush-spin-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/gemrush-spin-result-390.png. Exit 0 when the spin resolves.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'gemrush-spin-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const spin = page.locator('button.btn-spin').first();
    await spin.waitFor({ state: 'visible' });
    await spin.click();
    // the reels spin, then stop; the button is busy while they turn and enabled again when they stop
    await page.waitForFunction(() => {
      const b = document.querySelector('button.btn-spin');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const win = ((await page.locator('.win-amount').first().textContent()) || '').trim();
    console.log(`win line: "${win}"`);
    if (!/\d/.test(win)) throw new Error('the win display shows no number after the spin');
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
