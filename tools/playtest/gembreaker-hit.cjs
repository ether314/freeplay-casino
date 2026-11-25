// Gem Breaker's first hit (art lane, 2026-11-25). The layout audit's screenshots show the bricks before a launch. This check presses Launch, steers
// the paddle with the arrow keys for a few seconds, and screenshots the field with the score at 390 px (2x). It proves the ball is played: the
// score rises above 0 (a brick was broken) or a life is lost (the ball fell past the paddle), so the round is live.
//
// Usage: node tools/playtest/gembreaker-hit.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; about ten seconds)
//        the screenshot goes to outFile, default <tmp>/gembreaker-hit-390.png. Exit 0 when the ball is played (a score or a lost life).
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'gembreaker-hit-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/gembreaker', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const readState = () => page.evaluate(() => document.body.innerText || '');
    const before = await readState();
    const livesBefore = (before.match(/Lives\s*[●•]*\s*·?/) || [''])[0];
    await page.getByRole('button', { name: 'Launch', exact: true }).first().click();
    // steer the paddle under the ball for a few seconds
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(i % 40 < 20 ? 'ArrowRight' : 'ArrowLeft');
      await page.waitForTimeout(90);
    }
    await page.waitForTimeout(400);
    const after = await readState();
    const scoreMatch = after.match(/SCORE\s*\n?\s*(\d+)/i) || after.match(/Score\s*\n?\s*(\d+)/);
    const score = scoreMatch ? Number(scoreMatch[1]) : null;
    const livesAfter = (after.match(/Lives\s*[●•]*\s*·?/) || [''])[0];
    console.log(`score: ${score}`);
    console.log(`lives before: "${livesBefore}", after: "${livesAfter}"`);
    const lostLife = livesAfter !== livesBefore;
    if (!((score !== null && score > 0) || lostLife)) throw new Error('the ball was not played: no score and no lost life');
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
