// Gem Dig's field, shown after Start (art lane, 2026-11-25). The layout audit's screenshots stop at the Start card, because the field only
// appears once the game starts, so this check presses Start, digs one cell and screenshots the field at 390 px (2x, a phone screen).
// It proves two things: the field is drawn (25 cells in a 5 x 5 grid), and a dug cell shows its result (a gem or an empty mark).
//
// Usage: node tools/playtest/gemdig-field.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; a few seconds)
//        the screenshot goes to outFile, default <tmp>/gemdig-field-390.png. Exit 0 when the field is drawn and a cell reveals a result.
//        --gem also digs until a gem shows and screenshots it (outFile with -gem before .png).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const CELLS = 25;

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
  const out = process.argv[2] || path.join(os.tmpdir(), 'gemdig-field-390.png');
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/dig', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // the Start card's button; the field appears when the game starts
    await page.getByRole('button', { name: 'Start', exact: true }).first().click();
    await page.waitForTimeout(600);
    const cells = page.locator('button.gd-cell');
    const count = await cells.count();
    console.log(`field cells drawn: ${count} (want 25)`);
    if (count !== 25) throw new Error(`the field has ${count} cells, not 25`);
    // dig one cell (the first enabled one) and wait for its result class
    await cells.nth(12).click();
    await page.waitForTimeout(400);
    const revealed = await page.evaluate(() => {
      const c = document.querySelectorAll('button.gd-cell')[12];
      return c ? c.className : '';
    });
    console.log(`dug cell 13 class: "${revealed}"`);
    const shown = /gd-found|gd-empty/.test(revealed);
    if (!shown) throw new Error('the dug cell shows neither a gem nor an empty mark');
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`width ${width}: sideways scroll ${sideways}px`);
    if (sideways > 1) throw new Error(`the page scrolls sideways by ${sideways}px at ${width}px`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`screenshot: ${out}`);
    // --gem: keep digging (up to the twelve digs) until a gem shows, and screenshot the field with the gem uncovered
    if (process.argv.includes('--gem')) {
      let found = false;
      for (let i = 0; i < CELLS && !found; i++) {
        if (await cells.nth(i).isDisabled()) continue;
        await cells.nth(i).click();
        await page.waitForTimeout(250);
        found = (await page.locator('button.gd-cell.gd-found').count()) > 0;
      }
      if (!found) throw new Error('no gem was found within the twelve digs; rerun the check');
      const gemOut = out.replace(/\.png$/, '') + '-gem.png';
      await page.screenshot({ path: gemOut, fullPage: false });
      console.log(`gem screenshot: ${gemOut}`);
    }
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
