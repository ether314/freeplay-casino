// Lucky Wheel's spin result (art lane, 2026-11-25). The layout audit's screenshots show the wheel before a spin. This check adds a chip, presses Spin,
// waits for the result line to leave "Spinning…" (the Spin button is enabled again once the wheel stops), centres the wheel, and screenshots it at
// 390 px (2x). The result names the segment ("<label>! You win …") or says "Nothing this time." It proves a spin resolves.
//
// Usage: node tools/playtest/wheel-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/wheel-result-390.png. Exit 0 when the spin resolves to a result line.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'wheel-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/wheel', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.locator('button.chip').first().click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Spin', exact: true }).first().click();
    // the wheel turns while the line reads "Spinning…"; the result names the segment once it stops
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Spin');
      return t && !/Spinning|Set your stake/.test(t) && b && !b.disabled;
    }, null, { timeout: 60000 });
    // a win plays a celebration (a banner and a coin shower) over the wheel for about eight seconds; wait for it to clear before the shot
    await page.waitForTimeout(8500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!msg || /Spinning|Set your stake/.test(msg)) throw new Error('the spin did not resolve to a result line');
    await page.evaluate(() => {
      const s = document.querySelector('.wheel-screen');
      if (s) s.scrollIntoView({ block: 'center' });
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
