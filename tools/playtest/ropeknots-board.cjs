// Rope Knots board playtest (games lane): the board is a wooden deck (assets/pieces/lane-wood.webp), and each of the seven knots is a rendered knot
// piece (assets/pieces/knot.webp) before and after the ties. A tied knot is tinted by the two rope colors it joins: its tint layer is masked by the knot
// picture. The text stays in the page, unchanged. Checks Rope Knots and its Boost at 390 by 844 px.
// Usage: node tools/playtest/ropeknots-board.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const ROUTES = ['ropeknots', 'ropeknotsboost'];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const route of ROUTES) {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message)));
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('section.game .rkn-board', { timeout: 15000 });
      await page.waitForTimeout(400);
      const before = await page.evaluate(() => {
        const board = document.querySelector('section.game .rkn-board');
        const knots = [...board.querySelectorAll('.rkn-knot')];
        return {
          deck: getComputedStyle(board).backgroundImage,
          knots: knots.length,
          pictured: knots.filter((k) => /knot\.webp/.test(getComputedStyle(k).backgroundImage)).length,
          texts: knots.map((k) => k.textContent),
        };
      });
      checked++;
      const seen = failures.length;
      if (!/lane-wood\.webp/.test(before.deck)) failures.push(`${route}: the board is not a wooden deck (${before.deck.slice(0, 60)})`);
      if (before.knots !== 7) failures.push(`${route}: ${before.knots} knot pieces, not seven`);
      if (before.pictured !== 7) failures.push(`${route}: ${before.pictured} of seven knot pieces show the rendered knot`);
      if (before.texts.some((t, i) => t !== `Knot ${i + 1}`)) failures.push(`${route}: the knot texts changed`);
      if (failures.length === seen) console.log(`ok: ${route} lays seven rendered knots on a wooden deck`);
      await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
      // seven ties take a few seconds: wait for the board to finish
      await page.waitForFunction(() => document.querySelector('section.game .rkn-board.done'), null, { timeout: 30000 }).catch(() => {});
      const after = await page.evaluate(() => {
        const knots = [...document.querySelectorAll('section.game .rkn-knot.tied')];
        return knots.map((k) => {
          const tint = getComputedStyle(k, '::before');
          const mask = tint.maskImage || tint.webkitMaskImage || '';
          return { mask: /knot\.webp/.test(mask), bg: tint.backgroundImage };
        });
      });
      if (after.length !== 7) failures.push(`${route}: ${after.length} tied knots after the deal, not seven`);
      if (after.some((t) => !t.mask)) failures.push(`${route}: a tied knot is not tinted through the rendered knot`);
      if (after.some((t) => !/linear-gradient/.test(t.bg))) failures.push(`${route}: a tied knot is not tinted by its two rope colors`);
      if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
      await page.context().close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`checked ${checked} routes`);
  if (failures.length) {
    for (const f of failures) console.log('FAIL: ' + f);
    process.exit(1);
  }
  console.log('all rope knot boards laid on the deck');
});
