// Gem Rush 3D's spin result (art lane, 2026-11-25), for the two 3D drum machines: ROUTE=gem3d (default) and ROUTE=gemhd (the HD gems). The
// layout audit's screenshots show the drums before a spin. This check waits for the physics and the 3D drums to load (the SPIN button is enabled),
// presses SPIN, waits for the reels to stop (the button is enabled again), centres the 3D drums, and screenshots them at 390 px (2x). It proves a
// spin resolves: the win line shows a number after the reels stop.
//
// Usage: [ROUTE=gemhd] [MAX_SPINS=20] node tools/playtest/gem3d-result.cjs [outFile]   (MAX_SPINS presses until a spin pays; unset, one spin as before)   (run from the repo root; needs Playwright with Chromium; under a minute)
//        the screenshot goes to outFile, default <tmp>/<route>-result-390.png. Exit 0 when the spin resolves to a win amount.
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
  const route = process.env.ROUTE || 'gem3d';
  const out = process.argv[2] || path.join(os.tmpdir(), `${route}-result-390.png`);
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    // the SPIN button is disabled until the 3D drums are ready
    await page.waitForFunction(() => {
      const b = document.querySelector('button.btn-spin');
      return b && !b.disabled;
    }, null, { timeout: 60000 });
    // a spin pays about one time in three; press again (up to MAX_SPINS) until the win line shows a non-zero amount, so the picture is of a win
    const maxSpins = Number(process.env.MAX_SPINS) || 1;
    let spinsDone = 0;
    let win = '';
    for (; spinsDone < maxSpins; spinsDone++) {
      await page.locator('button.btn-spin').first().click();
      await page.waitForTimeout(500);
      await page.waitForFunction(() => {
        const b = document.querySelector('button.btn-spin');
        return b && !b.disabled;
      }, null, { timeout: 60000 });
      await page.waitForTimeout(800);
      win = ((await page.locator('.win-amount').first().textContent()) || '').trim();
      if (/[1-9]/.test(win)) break;
    }
    console.log(`spins pressed: ${spinsDone + 1}`);
    console.log(`${route} win line: "${win}"`);
    if (!/\d/.test(win)) throw new Error('the win line shows no number after the spin');
    if (process.env.MAX_SPINS && !/[1-9]/.test(win)) throw new Error(`no paying spin in ${spinsDone + 1} spins`);
    await page.evaluate(() => {
      const c = document.querySelector('canvas');
      if (c) c.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(300);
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
