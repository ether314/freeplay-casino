// Idle cards playtest: before the first deal, Dragon Tiger's two empty slots show the card family's face-down back (a background image, not the
// old dashed box), and Baccarat's two empty hands show two dimmed backs drawn by ::before and ::after. A deal clears both: the slot's ghost is
// replaced by the dealt card, and no Baccarat hand shows backs again, not even the one still waiting for its first card, on this deal or a later
// one. Baccarat's backs never make a hand taller than it is without them: checked at phone (upright and sideways), 320 px, tablet and desktop
// sizes. Checks each route and its Boost twin.
// Usage: node tools/playtest/idle-cards.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
// viewport, then the size Baccarat's backs take there: the dealt card's, except where the empty row is held lower for the fold (320 px, short tablet)
const SIZES = [
  [390, 844, 60, 84], [320, 640, 54, 76], [844, 390, 60, 84], [568, 320, 60, 84], [533, 768, 60, 84], [600, 700, 75, 108], [640, 900, 75, 108], [800, 600, 92, 132], [1280, 900, 92, 132],
];
// press Deal and read the hands in the same task: the first card is down, the other hand has none yet
const dealNow = () => {
  [...document.querySelectorAll('section.game button')].find((b) => b.textContent === 'Deal').click();
  return [...document.querySelectorAll('section.game .bac-cards')].map((h) => ({ cards: h.children.length, shown: ['::before', '::after'].filter((p) => getComputedStyle(h, p).content !== 'none').length }));
};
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
  const open = async (route, width, height, errors) => {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForSelector('section.game', { timeout: 15000 });
    await page.waitForTimeout(400);
    return page;
  };
  try {
    for (const spec of specs) {
      for (const route of [spec.id, spec.id + 'boost']) {
        const errors = [];
        const page = await open(route, 390, 844, errors);
        const idle = await page.evaluate(spec.idle);
        checked++;
        const bad = spec.check(idle);
        if (bad) failures.push(`${route}: ${bad}`);
        else console.log(`ok: ${route} shows its face-down backs before the first deal`);
        if (spec.id === 'dragontiger') {
          await page.locator('section.game button', { hasText: /^Deal$/ }).first().click();
          await page.waitForTimeout(3000);
          const left = await page.evaluate(spec.live);
          if (left !== 0) failures.push(`${route}: ${left} ghost slot(s) survive the deal`);
        } else {
          for (const round of [1, 2]) {
            const now = await page.evaluate(dealNow);
            if (!now.some((h) => h.cards === 0)) failures.push(`${route}, deal ${round}: no hand was still waiting when read`);
            if (now.some((h) => h.shown)) failures.push(`${route}, deal ${round}: backs show while dealing (${JSON.stringify(now)})`);
            await page.waitForFunction(() => [...document.querySelectorAll('section.game button')].some((b) => b.textContent === 'Deal' && !b.disabled), null, { timeout: 15000 });
            const after = await page.evaluate(() => [...document.querySelectorAll('section.game .bac-cards')].map((h) => ({ cards: h.querySelectorAll('.bac-card').length, shown: ['::before', '::after'].filter((p) => getComputedStyle(h, p).content !== 'none').length })));
            if (after.some((h) => h.cards === 0)) failures.push(`${route}, deal ${round}: a hand has no dealt card after the deal`);
            if (after.some((h) => h.shown)) failures.push(`${route}, deal ${round}: the backs survive the deal`);
          }
        }
        if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
      }
    }
    for (const route of ['baccarat', 'baccaratboost']) {
      for (const [width, height, bw, bh] of SIZES) {
        const errors = [];
        const page = await open(route, width, height, errors);
        const tag = `${route} at ${width} by ${height}`;
        const read = () => [...document.querySelectorAll('section.game .bac-hand')].map((hand) => {
          const sizes = ['::before', '::after'].map((p) => { const cs = getComputedStyle(hand.querySelector('.bac-cards'), p); return parseFloat(cs.width) + ' by ' + parseFloat(cs.height); });
          return { hand: hand.getBoundingClientRect().height, sizes };
        });
        const idle = await page.evaluate(read);
        await page.addStyleTag({ content: '.bac-cards::before, .bac-cards::after { display: none !important; }' });
        await page.waitForTimeout(100);
        const bare = await page.evaluate(read);
        checked++;
        const seen = failures.length;
        if (idle.length !== 2) failures.push(`${tag}: ${idle.length} hand(s), want 2`);
        idle.forEach((x, i) => {
          if (x.sizes.some((z) => z !== `${bw} by ${bh}`)) failures.push(`${tag}: hand ${i + 1} backs are ${x.sizes.join(' and ')}, want ${bw} by ${bh}`);
          if (Math.abs(x.hand - bare[i].hand) > 0.5) failures.push(`${tag}: the backs change hand ${i + 1}'s height (${x.hand} with, ${bare[i].hand} without)`);
        });
        if (failures.length === seen) console.log(`ok: ${tag}: backs ${bw} by ${bh}, hands no taller with them`);
        if (errors.length) failures.push(`${tag}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`checked ${checked} route visits`);
  if (failures.length) {
    for (const f of failures) console.log('FAIL: ' + f);
    process.exit(1);
  }
  console.log('all idle cards shown');
});
