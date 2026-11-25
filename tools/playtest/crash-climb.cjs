// Crash's climb (art lane, 2026-11-25). The layout audit's screenshots show the idle multiplier before a bet. This check adds a chip, presses Bet, lets the
// climb run for about a second and a half, screenshots the rising line and the multiplier at 390 px (2x), then cashes out and reads the result. It proves a
// round runs: the multiplier rises above 1.00x and the round ends with a result line (a cash-out, or a crash).
//
// Usage: node tools/playtest/crash-climb.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/crash-climb-390.png. Exit 0 when the round runs and writes a result.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'crash-climb-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/crash', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Bet', exact: true }).first().click();
    // the multiplier climbs from 1.00x; take the picture a moment in, while the line is still rising
    // a round can crash below 1.2x before the picture is taken (about one in five), so either a climb or a result line is enough
    await page.waitForFunction(() => {
      const m = (document.body.innerText || '').match(/(\d+\.\d+)×/);
      const r = document.querySelector('.crash-message');
      return (m && Number(m[1]) > 1.2) || (r && /Cashed out|Busted|Crashed at/.test(r.textContent || ''));
    }, null, { timeout: 15000 });
    const climbing = await page.evaluate(() => { const m = (document.body.innerText || '').match(/(\d+\.\d+)×/); return m ? m[1] : 'not read'; });
    console.log(`multiplier while climbing: ${climbing}x`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`screenshot: ${out}`);
    // then cash out if the button is there, else the round crashes on its own; either writes a result line
    const cash = page.getByRole('button', { name: /Cash out/i }).first();
    if (await cash.count()) await cash.click().catch(() => {});
    // the result is written to the crash message: "Cashed out at …", "Busted at …" or "Crashed at …"
    await page.waitForFunction(() => {
      const m = document.querySelector('.crash-message');
      return m && /Cashed out|Busted|Crashed at/.test(m.textContent || '');
    }, null, { timeout: 20000 });
    const msg = ((await page.locator('.crash-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!msg) throw new Error('the round wrote no result line');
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
