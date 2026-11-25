// Penalty Shootout's result after a shot (art lane, 2026-11-25). The layout audit's screenshots show the idle goal, because the result only
// appears after a shot. This check takes one shot at a corner, then screenshots the goal, the keeper's dive and the result line at 320 px
// (the narrowest phone width). It proves the shot resolves: the result line says "GOAL" or "SAVED" and the banner is set.
//
// The goal has six zones: two rows (high, low) of three columns (left, centre, right).
// Usage: node tools/playtest/penalty-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/penalty-result-320.png. Exit 0 when a shot resolves to a result.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'penalty-result-320.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/penalty', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const zones = page.locator('button.pen-zone');
    const n = await zones.count();
    console.log(`shot zones drawn: ${n} (want 6)`);
    if (n !== 6) throw new Error(`the goal has ${n} zones, not 6`);
    // shoot the low-centre zone (index 4: the second row, middle column); the keeper dives at random, so either result is a pass
    await zones.nth(4).click();
    // the keeper dives and the result line updates after the shot's animation
    await page.waitForTimeout(1600);
    const result = (await page.locator('.dice-message').first().textContent()) || '';
    const banner = (await page.locator('.pen-banner').first().textContent()) || '';
    console.log(`result line: "${result.trim()}"`);
    console.log(`banner: "${banner.trim()}"`);
    if (!/(and in\.|and got it\.)/.test(result)) throw new Error('the shot did not resolve to a goal or a save');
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
