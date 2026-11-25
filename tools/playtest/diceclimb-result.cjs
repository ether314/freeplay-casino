// Dice Climb's step result (art lane, 2026-11-25). The layout audit's screenshots show the empty climb, because a roll only shows after a pick and
// a Roll. This check picks one safe roll, presses Roll, waits for the die to settle (the message names the result), and screenshots the die and
// the climb at 390 px (2x). It proves a roll resolves: one die face shows (1 to 6) and the message names the outcome.
//
// Usage: node tools/playtest/diceclimb-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/diceclimb-result-390.png. Exit 0 when the roll shows a face.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'diceclimb-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/diceclimb', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.dc-pick', { hasText: '1 safe' }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Roll', exact: true }).first().click();
    // the die turns and settles; the message names the outcome once the roll is done
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      return m && /(safe|bust|busted|climb|Climb|lost|won|Safe|Bust)/.test(m.textContent || '') && !/Rolling|…/.test(m.textContent || '');
    }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const faces = await page.locator('.dc-die').allTextContents();
    const shown = faces.map((t) => t.trim()).filter((t) => /^[1-6]$/.test(t));
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`die faces shown: ${JSON.stringify(shown)}`);
    console.log(`message: "${msg}"`);
    if (shown.length < 1) throw new Error('no die face is shown after the roll');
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
