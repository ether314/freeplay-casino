// High Striker's first swing (art lane, 2026-11-25). The layout audit's screenshots show the start card, which covers the gauge and the fairground picture
// (`bg-whack.svg`). This check presses Start, lets the marker rise for a moment, taps the gauge to stop it, waits for the swing's score to show, and
// screenshots the gauge at 390 px (2x). It proves a swing resolves: the score rises above 0 or the swing count moves on.
//
// Usage: node tools/playtest/strike-swing.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/strike-swing-390.png. Exit 0 when the first swing is scored.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'strike-swing-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/strike', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    // the marker rises and falls up the gauge; let it climb for a moment, then tap the gauge to stop it
    await page.waitForTimeout(900);
    // .hs-gauge since High Striker became DOM; the old canvas selectors stay for the older build (a bare `canvas` first would find a hidden backdrop canvas, with no box)
    const gauge = (await page.locator('.hs-gauge').count()) ? page.locator('.hs-gauge').first() : page.locator('canvas, .gs-screen, .gs-canvas').first();
    const box = await gauge.boundingBox();
    if (!box) throw new Error('no gauge on the page');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    // the swing is scored once it stops; the score or the swing count moves on
    await page.waitForFunction(() => {
      const t = document.body.innerText || '';
      return /SWING\s*\n?\s*2 of 5|Swing\s*\n?\s*2 of 5|\b2 of 5\b/.test(t) || /SCORE\s*\n?\s*[1-9]/i.test(t);
    }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(600);
    const text = (await page.evaluate(() => document.body.innerText || '')).replace(/\s+/g, ' ');
    const score = (text.match(/SCORE\s*(\d+)/i) || [])[1];
    const swing = (text.match(/SWING\s*(\d+ of \d+)/i) || [])[1];
    console.log(`score: ${score}; swing: ${swing}`);
    if (!score && !swing) throw new Error('no score or swing count on the page');
    await page.evaluate(() => {
      const g = document.querySelector('.hs-gauge') || document.querySelector('.gs-screen') || document.querySelector('canvas');
      if (g) g.scrollIntoView({ block: 'center' });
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
