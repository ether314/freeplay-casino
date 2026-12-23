// Quick Draw's round result (art lane, 2026-11-25). The layout audit's screenshots show the Start card, because a round only shows its result
// after Start, a wait for the green, and a tap. This check presses Start, waits for the pad to turn green (the pad's class is "go"), taps it,
// and screenshots the timed result and the score at 390 px (2x). It proves a round resolves: the pad shows a time ("N ms", class "hit").
//
// Usage: node tools/playtest/quickdraw-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/quickdraw-result-390.png. Exit 0 when a round shows a time.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'quickdraw-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/reaction', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    // the pad turns green after a random 1.2 to 4 seconds; wait for it, then tap it (under 100 ms would count as early)
    await page.locator('button.qd-pad.go').first().waitFor({ state: 'attached', timeout: 15000 });
    await page.waitForTimeout(150);
    await page.locator('button.qd-pad').first().click();
    await page.waitForTimeout(400);
    const cls = (await page.locator('button.qd-pad').first().getAttribute('class')) || '';
    const label = ((await page.locator('.qd-label').first().textContent()) || '').trim();
    console.log(`pad class: "${cls}"`);
    console.log(`pad label: "${label}"`);
    if (!/\bhit\b/.test(cls)) throw new Error('the round did not record a tap (the pad did not show a time)');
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
