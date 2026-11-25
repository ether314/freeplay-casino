// Lucky Numbers' draw result (art lane, 2026-11-25). The layout audit's screenshots show the grid before a draw. This check presses Quick pick (six numbers
// for the player), then Draw, waits for the draw counter to read "Draws 1" (the balls have dropped and the match is counted), reads the result line
// (".dice-message", the tier message), centres the draw and screenshots it at 390 px (2x). It proves a draw resolves: the counter moves and a result
// line shows.
//
// Usage: node tools/playtest/lottery-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/lottery-result-390.png. Exit 0 when the draw resolves.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'lottery-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/lottery', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Quick pick', exact: true }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Draw', exact: true }).first().click();
    // the balls drop and the counter moves from "Draws 0" to "Draws 1" once the match is counted
    await page.waitForFunction(() => {
      return [...document.querySelectorAll('.gs-best')].some((x) => /Draws 1\b/.test(x.textContent || ''));
    }, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const balls = await page.locator('.lt-ball').count();
    console.log(`balls shown: ${balls}`);
    console.log(`result line: "${msg}"`);
    if (!msg || /Ready|Pick|machine picked/.test(msg)) throw new Error('the draw did not write a result line');
    await page.evaluate(() => {
      const d = document.querySelector('.lt-draw-wrap');
      if (d) d.scrollIntoView({ block: 'center' });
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
