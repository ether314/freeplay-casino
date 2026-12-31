// Idle reels playtest: before the first spin, the six one-line slot families (Triple Seven, Nudge Reels, Crown Wild Triple, Bell Bonus,
// Star Double, Two Reel) show a fixed sample row from their own strip (seven, bar, bell; two reels: seven, bar) instead of blank cards with a
// dash. The sample is drawn with the world's own art, as a spun reel is (js/sym-skin.js picks it by the picture's alt, so the alt stays the
// symbol name), the reels box says it is not spun yet until the first spin, and nothing reads as won or lost. Checks each route and its Boost
// twin at 390 by 844 px, opened directly and then again by in-app navigation (the art swap is already running then).
// Usage: node tools/playtest/idle-reels.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
// game: the route id; reel: the reel cell class; sample: the symbols the idle reels must show, left to right; world: whose art they are drawn in
const GAMES = [
  ['triple', 'tr-reel', ['seven', 'bar', 'bell'], 'vegas'],
  ['nudge', 'tr-reel', ['seven', 'bar', 'bell'], 'neon'],
  ['wildtriple', 'ww-reel', ['seven', 'bar', 'bell'], 'royal'],
  ['bellbonus', 'bb-reel', ['seven', 'bar', 'bell'], 'saloon'],
  ['stardouble', 'sd-reel', ['seven', 'bar', 'bell'], 'cosmos'],
  ['tworeel', 'tw-reel', ['seven', 'bar'], 'deepsea'],
];
// what the idle reels show: alt and file of each picture, and the reels box's own label
const readIdle = (cls) => {
  const cells = [...document.querySelectorAll('section.game .' + cls)];
  const imgs = cells.map((c) => c.querySelector('img'));
  const box = cells[0] && cells[0].parentElement;
  const msg = document.querySelector('.dice-message');
  return {
    cells: cells.length,
    alts: imgs.map((i) => (i ? i.alt : null)),
    srcs: imgs.map((i) => (i ? i.getAttribute('src') : null)),
    loaded: imgs.map((i) => (i ? i.complete && i.naturalWidth > 0 : false)),
    role: box ? box.getAttribute('role') : null,
    label: (box && box.getAttribute('aria-label')) || '',
    msgClass: msg ? msg.className : '',
    markers: document.querySelectorAll('section.game .win, section.game .lose, section.game .done, section.game .win-cell').length,
    dashes: cells.filter((c) => c.textContent.trim() === '—').length,
  };
};
// the art swap and the picture files arrive a moment after the page: wait for them, then the assertions say what is wrong if they never do
const settle = (page, cls, n) => page.waitForFunction(([cls, n]) => {
  const imgs = [...document.querySelectorAll('section.game .' + cls + ' img')];
  return imgs.length === n && imgs.every((i) => /sym-[a-z]+-[a-z]+\.webp$/.test(i.getAttribute('src')) && i.complete && i.naturalWidth > 0);
}, [cls, n], { timeout: 5000 }).catch(() => {});
const idleProblems = (s, sample, world) => {
  const out = [];
  const want = sample.map((n) => `assets/slotscenes/sym-${world}-${n}.webp`);
  if (s.cells !== sample.length) return [`${s.cells} reels, want ${sample.length}`];
  if (JSON.stringify(s.alts) !== JSON.stringify(sample)) out.push(`idle reels read ${JSON.stringify(s.alts)}, want ${JSON.stringify(sample)}`);
  if (JSON.stringify(s.srcs) !== JSON.stringify(want)) out.push(`idle reels show ${JSON.stringify(s.srcs)}, want the ${world} art ${JSON.stringify(want)}`);
  if (s.loaded.some((ok) => !ok)) out.push(`a sample symbol did not load (${s.loaded.join(',')})`);
  if (s.role !== 'group' || !/not spun yet/i.test(s.label)) out.push(`the reels box does not say it is not spun yet (role ${s.role}, label "${s.label}")`);
  if (s.dashes) out.push(`${s.dashes} reel(s) still show a dash`);
  if (s.markers || /\b(win|lose)\b/.test(s.msgClass)) out.push(`reads as spun before the first spin (${s.msgClass}, ${s.markers} result marker(s))`);
  return out;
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
  try {
    for (const [id, reel, sample, world] of GAMES) {
      for (const route of [id, id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await settle(page, reel, sample.length);
        const bad = idleProblems(await page.evaluate(readIdle, reel), sample, world);
        checked++;
        for (const b of bad) failures.push(`${route}: ${b}`);
        if (!bad.length) console.log(`ok: ${route} shows ${sample.join(' ')} in the ${world} art before the first spin`);
        // the first spin takes the "not spun yet" label off the reels box
        await page.locator('section.game button', { hasText: /^Spin$/ }).first().click();
        await page.waitForTimeout(2500);
        const after = await page.evaluate(readIdle, reel);
        if (after.role || after.label) failures.push(`${route}: the "not spun yet" label survives the first spin (${after.role}, "${after.label}")`);
        if (errors.length) failures.push(`${route}: page errors: ${errors.slice(0, 2).join(' | ')}`);
        await page.context().close();
      }
    }
    // one page, route after route: the art swap is already watching when each game mounts
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await page.goto(base, { waitUntil: 'load' });
    for (const [id, reel, sample, world] of GAMES) {
      for (const route of [id, id + 'boost']) {
        const title = await page.evaluate(() => document.querySelector('section.game h1')?.textContent || '');
        await page.evaluate((r) => { location.hash = '#/' + r; }, route);
        await page.waitForFunction(([t, cls]) => { const h = document.querySelector('section.game h1'); return h && h.textContent !== t && document.querySelector('section.game .' + cls); }, [title, reel], { timeout: 15000 });
        await settle(page, reel, sample.length);
        const bad = idleProblems(await page.evaluate(readIdle, reel), sample, world);
        checked++;
        for (const b of bad) failures.push(`${route} (in-app): ${b}`);
      }
    }
    await page.context().close();
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`checked ${checked} route visits`);
  if (failures.length) {
    for (const f of failures) console.log('FAIL: ' + f);
    process.exit(1);
  }
  console.log('all idle reels shown');
});
