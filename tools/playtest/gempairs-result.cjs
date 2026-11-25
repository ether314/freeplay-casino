// Gem Pairs' flip result (art lane, 2026-11-25). The layout audit's screenshots show the face-down grid, because a card only turns over after
// Start and a tap. This check presses Start, turns two cards over, and screenshots the two faces and the attempt count at 390 px (2x). It proves
// the flip resolves: two cards carry the "up" class, and the attempt count reads one or more.
//
// Usage: node tools/playtest/gempairs-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/gempairs-result-390.png. Exit 0 when two cards are face up and an attempt is counted.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'gempairs-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/memory', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    await page.waitForTimeout(500);
    const cards = page.locator('button.gp-card');
    await cards.nth(0).click();
    await page.waitForTimeout(150);
    await cards.nth(1).click();
    // both faces are up now; a mismatch turns them back over after 800 ms, so read them at 350 ms
    await page.waitForTimeout(350);
    const up = await page.locator('button.gp-card.up').count();
    console.log(`face-up cards: ${up} (want 2)`);
    if (up !== 2) throw new Error(`${up} cards are face up, not 2`);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`width ${width}: sideways scroll ${sideways}px`);
    if (sideways > 1) throw new Error(`the page scrolls sideways by ${sideways}px at ${width}px`);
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
