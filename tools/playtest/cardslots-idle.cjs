// Card Pair and Bridge Hands idle slots playtest (games lane): before the first deal the empty slots wear the card family's rendered back (the same
// back as the other card tables, on felt) instead of blank dim boxes. The dealt faces stay as they were. Checks the five slots of Card Pair Draw and
// Bridge Hands, and their Boosts, at 390 by 844 px, and that each board lies on the card tables' felt (css/feltskin.css).
// Usage: node tools/playtest/cardslots-idle.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { watchLoads, painted, wrongPictures } = require('./painted.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
// empty: the selector of an empty slot; board: the board that holds the five slots
const GAMES = [
  { id: 'cardpair', board: '.cpd-board', empty: '.cpd-die.empty', dealt: '.cpd-die:not(.empty)' },
  { id: 'bridgehands', board: '.bhd-board', empty: '.bhd-card.empty', dealt: '.bhd-card:not(.empty)' },
];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  try {
    for (const g of GAMES) {
      for (const route of [g.id, g.id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        watchLoads(page, route, failures);
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        // the empty slots show the card family's back picture (assets/families/cards/back.webp)
        const backed = await page.waitForFunction((sel) => {
          const slots = [...document.querySelectorAll(sel)];
          return slots.length === 5 && slots.every((s) => /families\/cards\/back\.webp/.test(getComputedStyle(s).backgroundImage));
        }, g.empty, { timeout: 10000 }).then(() => true, () => false);
        checked++;
        const wrong = backed ? await wrongPictures(page, g.empty, '/families/cards/back.webp', 5) : [];
        failures.push(...wrong.map((w) => `${route}: ${w}`));
        if (!backed) {
          const seen = await page.evaluate((s) => [...document.querySelectorAll(s.empty)].map((e) => getComputedStyle(e).backgroundImage.slice(0, 60)), g).catch(() => []);
          failures.push(`${route}: the empty slots do not wear the card back (${JSON.stringify(seen.slice(0, 2))})`);
        } else if (!wrong.length) console.log(`ok: ${route} shows the rendered card back on its five empty slots`);
        // the board lies on the card tables' woven felt (css/feltskin.css): its background carries the felt's fiber tile and the felt's green
        const onFelt = await page.waitForFunction((sel) => {
          const board = document.querySelector(sel);
          const bg = board ? getComputedStyle(board).backgroundImage : '';
          return /felt-fibers\.webp/.test(bg) && bg.includes('rgb(13, 90, 60)');
        }, g.board, { timeout: 10000 }).then(() => true, () => false);
        if (!onFelt) {
          const bg = await page.evaluate((sel) => (document.querySelector(sel) ? getComputedStyle(document.querySelector(sel)).backgroundImage : 'no board'), g.board).catch(() => '?');
          failures.push(`${route}: the board is not on the card table felt (${String(bg).slice(0, 80)})`);
        } else console.log(`ok: ${route} board lies on the felt`);
        // the deal still draws faces on those slots, and a dealt slot never wears the back
        await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
        await page.waitForFunction((s) => {
          const board = document.querySelector(s.board);
          return board && !board.querySelector(s.empty) && !/Dealing/.test(document.querySelector('.dice-message')?.textContent || '');
        }, g, { timeout: 15000 }).catch(() => {});
        const afterDeal = await page.evaluate((s) => {
          const dealt = [...document.querySelectorAll(s.dealt)];
          return { count: dealt.length, empty: document.querySelectorAll(s.empty).length };
        }, g);
        const worn = (await painted(page, g.dealt)).each.filter((urls) => urls.some((u) => u.endsWith('/families/cards/back.webp'))).length;
        if (afterDeal.count !== 5) failures.push(`${route}: ${afterDeal.count} dealt slots after a deal, not five`);
        if (worn !== 0) failures.push(`${route}: ${worn} dealt slots still wear the back`);
        if (afterDeal.empty !== 0) failures.push(`${route}: ${afterDeal.empty} slots still empty after a deal`);
        if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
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
  console.log('all empty card slots show the back');
});
