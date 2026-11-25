// Gem Stack's drop result (art lane, 2026-11-25). The layout audit's screenshots show the empty play area before a drop. This check presses Drop
// (enabled once the physics engine loads), waits for the drop to resolve (the height rises, or the run ends with "Missed the tower"), and retries
// with Play again up to four times, so a gem lands on the tower for the picture. It centres the play area and screenshots it at 390 px (2x),
// with the backdrop (js/backdrop.js) and the height. It proves a drop resolves: the height is 1 or more.
//
// Usage: node tools/playtest/gemstack-result.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; under a minute)
//        the screenshot goes to outFile, default <tmp>/gemstack-result-390.png. Exit 0 when a gem lands on the tower.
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
  const out = process.argv[2] || path.join(os.tmpdir(), 'gemstack-result-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/gemstack', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    const height = () => page.evaluate(() => Number((document.querySelector('.gs-score')?.textContent || '0').trim()));
    let landed = false;
    let attempts = 0;
    for (; attempts < 4 && !landed; attempts++) {
      if (attempts > 0) {
        // the last drop missed: start again, then drop when the next gem is ready
        await page.getByRole('button', { name: 'Play again', exact: true }).first().click();
        await page.waitForFunction(() => {
          const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop');
          return b && !b.disabled;
        }, null, { timeout: 30000 });
      }
      await page.getByRole('button', { name: 'Drop', exact: true }).first().click();
      // the drop resolves when the height rises (the gem landed) or the run ends (a miss shows Play again)
      await page.waitForFunction(() => {
        const h = Number((document.querySelector('.gs-score')?.textContent || '0').trim());
        const again = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Play again');
        return h >= 1 || (again && !again.hidden);
      }, null, { timeout: 30000 });
      await page.waitForTimeout(600);
      landed = (await height()) >= 1;
    }
    const msg = ((await page.locator('.dice-message').first().textContent()) || '').trim();
    const h = await height();
    console.log(`height: ${h} after ${attempts} attempt(s); message: "${msg}"`);
    if (!landed) throw new Error('no gem landed on the tower in four attempts');
    await page.evaluate(() => {
      const s = document.querySelector('.gs-screen');
      if (s) s.scrollIntoView({ block: 'center' });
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
