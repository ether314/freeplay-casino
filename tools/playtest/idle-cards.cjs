// Idle cards playtest: before the first deal, Dragon Tiger's two empty slots show the card family's face-down back (a background image, not the
// old dashed box), and Baccarat's two empty hands show two dimmed backs drawn by ::before and ::after. A deal clears both: the slot's ghost is
// replaced by the dealt card, and a hand with cards no longer shows its backs. Checks each route and its Boost twin at 390 by 844 px.
// Usage: node tools/playtest/idle-cards.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const BACK = 'card-family back';
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  const specs = [
    // Dragon Tiger: two ghost slots carrying the back image, then no ghost after the deal
    { id: 'dragontiger', idle: () => {
      const g = [...document.querySelectorAll('section.game .dt-card.ghost')];
      return { count: g.length, backs: g.filter((el) => getComputedStyle(el).backgroundImage.includes('back.webp')).length };
    }, live: () => document.querySelectorAll('section.game .dt-card.ghost').length, check: (s) => s.count === 2 && s.backs === 2 ? null : `Dragon Tiger ghosts: ${s.count} ghost(s), ${s.backs} with the card back (want 2 and 2)` },
    // Baccarat: two empty hands, each with a dimmed back from ::before and ::after
    { id: 'baccarat', idle: () => {
      const hands = [...document.querySelectorAll('section.game .bac-cards')];
      const pseudo = (el, p) => { const cs = getComputedStyle(el, p); return { img: cs.backgroundImage, op: parseFloat(cs.opacity), content: cs.content }; };
      return { hands: hands.length, empty: hands.filter((h) => h.children.length === 0).length,
        backs: hands.filter((h) => ['::before', '::after'].every((p) => { const x = pseudo(h, p); return x.img.includes('back.webp') && x.op < 0.9 && x.content !== 'none'; })).length };
    }, check: (s) => s.hands === 2 && s.empty === 2 && s.backs === 2 ? null : `Baccarat hands: ${s.hands} hand(s), ${s.empty} empty, ${s.backs} with two dimmed backs (want 2, 2, 2)` },
  ];
  try {
    for (const spec of specs) {
      for (const route of [spec.id, spec.id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await page.waitForTimeout(400);
        const idle = await page.evaluate(spec.idle);
        checked++;
        const bad = spec.check(idle);
        if (bad) failures.push(`${route}: ${bad}`);
        else console.log(`ok: ${route} shows its face-down backs before the first deal`);
        await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
        await page.waitForTimeout(3000);
        if (spec.id === 'dragontiger') {
          const left = await page.evaluate(spec.live);
          if (left !== 0) failures.push(`${route}: ${left} ghost slot(s) survive the deal`);
        } else {
          const after = await page.evaluate(() => {
            const hands = [...document.querySelectorAll('section.game .bac-cards')];
            return hands.map((h) => ({ cards: h.querySelectorAll('.bac-card').length, before: getComputedStyle(h, '::before').content }));
          });
          if (after.some((h) => h.cards === 0)) failures.push(`${route}: a hand has no dealt card after the deal`);
          if (after.some((h) => h.before !== 'none')) failures.push(`${route}: the backs survive the deal`);
        }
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
  console.log('all idle cards shown');
});
