// Rope Knots board playtest (games lane): the board is a wooden deck (assets/pieces/lane-wood.webp), and each of the seven knots is a rendered knot
// piece (assets/pieces/knot.webp) before and after the ties. A tied knot is tinted by the two rope colors it joins: its tint layer is masked by the knot
// picture. The text stays in the page, unchanged. The deck and knot pictures are loaded and decoded, and the deck keeps the walnut-and-brass tray
// (css/boardtrayskin.css). Checks Rope Knots and its Boost at 390 by 844 px, and in a short landscape (844 by 390 and 667 by 375) that the knots take no
// more height than the three rows of names they replaced (80 px), before and after the ties, and that before the deal the Calm/Wild choice starts no lower than it did with those rows (364 and 390 px).
// Usage: node tools/playtest/ropeknots-board.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { watchLoads, wrongPictures } = require('./painted.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const ROUTES = ['ropeknots', 'ropeknotsboost'];
// Tied knots whose two-color layer does not split down the middle of the picture, so one rope's color is missing or squeezed. The picture is square, as
// tall as the background size, and placed by the background position.
function offCenterTints(page) {
  return page.evaluate(() => [...document.querySelectorAll('section.game .rkn-knot.tied')].filter((k) => {
    const cs = getComputedStyle(k), tint = getComputedStyle(k, '::before');
    const size = parseFloat(cs.backgroundSize.split(' ')[1]);
    const at = parseFloat(cs.backgroundPositionX) / 100;
    const picture = at * (k.clientWidth - size) + size / 2;
    const split = parseFloat(tint.left) + parseFloat(tint.width) / 2;
    return !(Math.abs(split - picture) <= 1);
  }).length);
}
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
      watchLoads(page, route, failures);
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('section.game .rkn-board', { timeout: 15000 });
      // css/knotskin.css and the tray sheet load once the board is up
      await page.waitForFunction(() => /lane-wood/.test(getComputedStyle(document.querySelector('section.game .rkn-board')).backgroundImage)
        && [...document.styleSheets].some((s) => (s.href || '').includes('boardtrayskin')), null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(400);
      const before = await page.evaluate(() => {
        const board = document.querySelector('section.game .rkn-board');
        const knots = [...board.querySelectorAll('.rkn-knot')];
        return {
          deck: getComputedStyle(board).backgroundImage,
          tray: getComputedStyle(board).borderImageSource,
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
      if (!/board-tray\.webp/.test(before.tray)) failures.push(`${route}: the deck lost the walnut-and-brass tray (border image ${before.tray.slice(0, 60)})`);
      const wrong = [
        ...await wrongPictures(page, 'section.game .rkn-board', '/pieces/lane-wood.webp', 1),
        ...await wrongPictures(page, 'section.game .rkn-board', '/pieces/board-tray.webp', 1, { prop: 'borderImageSource' }),
        ...await wrongPictures(page, 'section.game .rkn-knot', '/pieces/knot.webp', 7),
      ];
      failures.push(...wrong.map((w) => `${route}: ${w}`));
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
      failures.push(...(await wrongPictures(page, 'section.game .rkn-knot.tied', '/pieces/knot.webp', 7, { pseudo: '::before', prop: 'maskImage' })).map((w) => `${route}: ${w}`));
      const skew = await offCenterTints(page);
      if (skew) failures.push(`${route}: ${skew} tied knots do not split their two colors down the middle of the knot`);
      if (after.length !== 7) failures.push(`${route}: ${after.length} tied knots after the deal, not seven`);
      if (after.some((t) => !t.mask)) failures.push(`${route}: a tied knot is not tinted through the rendered knot`);
      if (after.some((t) => !/linear-gradient/.test(t.bg))) failures.push(`${route}: a tied knot is not tinted by its two rope colors`);
      if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
      await page.context().close();
      // riskTop: where the Calm/Wild choice started before the deal with the rows of names (after it, the random loop chips set the height)
      for (const [width, height, riskTop] of [[844, 390, 364], [667, 375, 390]]) {
        const short = await (await browser.newContext({ viewport: { width, height } })).newPage();
        watchLoads(short, route, failures);
        await short.goto(base + '#/' + route, { waitUntil: 'load' });
        await short.waitForSelector('section.game .rkn-board', { timeout: 15000 });
        await short.waitForFunction(() => /knot\.webp/.test(getComputedStyle(document.querySelector('section.game .rkn-knot')).backgroundImage), null, { timeout: 10000 }).catch(() => {});
        await short.waitForTimeout(400);
        const fit = async (when) => {
          const got = await short.evaluate(() => {
            const box = (s) => document.querySelector('section.game ' + s).getBoundingClientRect();
            const clipped = [...document.querySelectorAll('section.game .rkn-knot')].filter((k) => k.scrollWidth > k.clientWidth).length;
            return { knots: box('.rkn-knots').height, risk: box('.rkn-risk').top, clipped };
          });
          const at = `${route} ${width}x${height} ${when}`;
          if (got.knots > 80.5) failures.push(`${at}: the knots are ${Math.round(got.knots)} px tall, over the 80 px of the three rows they replaced`);
          if (when === 'before the deal' && got.risk > riskTop + 0.5) failures.push(`${at}: the Calm/Wild choice starts at ${Math.round(got.risk)} px, lower than ${riskTop} px`);
          if (got.clipped) failures.push(`${at}: ${got.clipped} knot names do not fit their piece`);
        };
        await fit('before the deal');
        await short.locator('section.game button', { hasText: /^Deal$/ }).first().click();
        await short.waitForFunction(() => document.querySelector('section.game .rkn-board.done'), null, { timeout: 30000 }).catch(() => failures.push(`${route} ${width}x${height}: the deal never finished`));
        await fit('after the ties');
        const skewShort = await offCenterTints(short);
        if (skewShort) failures.push(`${route} ${width}x${height}: ${skewShort} tied knots do not split their two colors down the middle of the knot`);
        await short.context().close();
      }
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
