// Dragon Tiger's deal result (art lane, 2026-11-25). The layout audit's screenshots show the empty felt before a deal. This check adds a chip, picks
// Tiger, presses Deal, and waits for the result line to name the winner ("Dragon wins…", "Tiger wins…" or "A tie…"). It centres the felt before the
// screenshot, so the sticky top bar does not cover the two cards, and screenshots at 390 px (2x). It proves a deal resolves: a winner line shows.
//
// Usage: node tools/playtest/dragontiger-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/dragontiger-result-390.png. Exit 0 when the deal names a winner or a tie.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'dragontiger-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    // ROUTE picks the screen: dragontiger (default) or dragontigerboost, which mounts the same screen
    await page.goto(base + '#/' + (process.env.ROUTE || 'dragontiger'), { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.locator('button.dice-mode', { hasText: 'Tiger' }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Deal', exact: true }).first().click();
    // the cards turn over, then the message names the winner or a tie
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      return /(Dragon|Tiger) wins|A tie/.test(t) && !/Dealing/.test(t);
    }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!/(Dragon|Tiger) wins|A tie/.test(msg)) throw new Error('the deal did not name a winner or a tie');
    // centre the felt so the two cards sit clear of the top bar and the controls
    await page.evaluate(() => {
      const f = document.querySelector('.dt-felt');
      if (f) f.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(250);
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
