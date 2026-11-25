// Keno's draw result (art lane, 2026-11-25). The layout audit's screenshots show the empty board, because the drawn numbers only appear after
// the picks and a Play. This check presses Quick pick, then Play, waits for the draw to finish (the result line says "matched"), and screenshots
// the drawn balls and the matches at 390 px (2x). It proves a draw resolves: twenty balls are drawn and the result line counts the matches.
//
// Usage: node tools/playtest/keno-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/keno-result-390.png. Exit 0 when the draw resolves.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'keno-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/keno', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Quick pick', exact: true }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Play', exact: true }).first().click();
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && /matched/.test(m.textContent || '') && !/Drawing/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    const balls = await page.locator('.kn-drawn .kn-ball').count();
    const text = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`drawn balls: ${balls} (want 20)`);
    console.log(`result line: "${text}"`);
    if (balls !== 20) throw new Error(`the draw showed ${balls} balls, not 20`);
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
