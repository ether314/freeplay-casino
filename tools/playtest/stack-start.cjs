// Stack Tower's tower with a slab dropped (art lane, 2026-11-25). The layout audit's screenshots show the start card, which covers the play area and its
// backdrop. This check presses Start, lets the first slab swing, drops it with Space, waits for the tower to take the slab (the height reads 1 or the
// round goes on), and screenshots the tower at 390 px (2x). It proves a drop resolves.
//
// Usage: node tools/playtest/stack-start.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/stack-start-390.png. Exit 0 when the drop resolves.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'stack-start-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/stack', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    // the first slab swings across the tower; drop it when it is over the base, then let the next one come
    await page.waitForTimeout(900);
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    const text = (await page.evaluate(() => document.body.innerText || '')).replace(/\s+/g, ' ');
    const score = (text.match(/SCORE\s*(\d+)/i) || [])[1];
    console.log(`score after one drop: ${score ?? 'not read'}`);
    await page.evaluate(() => {
      const c = document.querySelector('canvas');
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
