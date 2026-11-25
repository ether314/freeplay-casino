// Marble Race's finished race (art lane, 2026-11-25). The REVIEW.md note on the empty idle track is the reason to read the track while it runs. This
// check backs the first marble, presses Start race, waits for the result line to name the outcome ("... wins the race!" or "... came Nth of five."),
// centres the track canvas, and screenshots it at 390 px (2x). It proves a race finishes: the result line names a finishing place.
//
// Usage: node tools/playtest/marbles-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; under a minute)
//        the screenshot goes to outFile, default <tmp>/marbles-result-390.png. Exit 0 when the race names a result.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'marbles-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/marbles', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await page.locator('button.mb-pick').first().click();
    await page.waitForTimeout(150);
    // the race starts from the Start race button, which the physics engine enables once a marble is backed
    const start = page.getByRole('button', { name: 'Start race', exact: true }).first();
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Start race');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    await start.click();
    // the marbles run down the ramps; the result line names the outcome once the race finishes
    await page.waitForFunction(() => {
      const m = document.querySelector('.dice-message');
      const t = (m && m.textContent) || '';
      return /wins the race!|came \w+ of five/.test(t);
    }, null, { timeout: 90000 });
    await page.waitForTimeout(500);
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    console.log(`result line: "${msg}"`);
    if (!/wins the race!|came \w+ of five/.test(msg)) throw new Error('the race did not finish with a result line');
    await page.evaluate(() => {
      const c = document.querySelector('canvas.gs-canvas');
      if (c) c.scrollIntoView({ block: 'center' });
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
