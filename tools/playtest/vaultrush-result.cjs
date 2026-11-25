// Vault Rush's spin result (art lane, 2026-11-25). The layout audit's screenshots show the vault before a spin. This check presses SPIN, waits for the
// reels to stop (the button is enabled again), reads the result line (".win-lines": "No win this spin.", a win such as "3× Crown", or "Hold & Win
// paid ..." when a bonus runs), and screenshots the vault at 390 px (2x). It proves a spin resolves: the result line names the outcome and is no
// longer "Spinning…". A Hold & Win feature can take a while, so the wait allows 60 s.
//
// Usage: node tools/playtest/vaultrush-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; about ten seconds)
//        the screenshot goes to outFile, default <tmp>/vaultrush-result-390.png. Exit 0 when the spin resolves to a result line.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'vaultrush-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/vaultrush', { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const spin = page.locator('button.btn-spin').first();
    await spin.waitFor({ state: 'visible' });
    await spin.click();
    // the reels turn while the line reads "Spinning…"; the button is enabled again once they stop
    await page.waitForFunction(() => {
      const b = document.querySelector('button.btn-spin');
      const l = document.querySelector('.win-lines');
      return b && !b.disabled && l && !/Spinning/.test(l.textContent || '');
    }, null, { timeout: 60000 });
    // a win plays a big-win banner and a coin shower over the reels for about eight seconds; wait for it to clear before the shot
    await page.waitForTimeout(8500);
    const line =((await page.locator('.win-lines').first().textContent()) || '').trim();
    console.log(`result line: "${line}"`);
    if (!line || /Spinning/.test(line)) throw new Error('the spin did not resolve to a result line');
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
