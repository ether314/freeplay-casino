// Five Card Deal's deal result (art lane, 2026-11-25). The layout audit's screenshots show five card backs before a deal. This check adds a chip, presses
// Deal, waits for all five cards to show and the result line to leave "Dealing…" and "Set your stake", then centres the hand and screenshots it at
// 390 px (2x). It proves a deal resolves: five cards and a written outcome.
//
// Usage: node tools/playtest/fivecard-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/fivecard-result-390.png. Exit 0 when the deal writes a result line.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'fivecard-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/fivecard', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Deal', exact: true }).first().click();
    // the cards turn over, then the spread's outcome is written; "Dealing…" and the prompt are not results
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      const cards = document.querySelectorAll('.hl-card:not(.ghost)').length;
      return t && !/Dealing|Set your stake/.test(t) && cards >= 5;
    }, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const cards = await page.locator('.hl-card:not(.ghost)').count();
    console.log(`cards shown: ${cards}`);
    if (cards < 5) throw new Error(`only ${cards} cards shown after the deal`);
    console.log(`result line: "${msg}"`);
    if (!msg || /Dealing|Set your stake/.test(msg)) throw new Error('the deal did not write a result line');
    await page.evaluate(() => {
      const r = document.querySelector('.hl-row');
      if (r) r.scrollIntoView({ block: 'center' });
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
