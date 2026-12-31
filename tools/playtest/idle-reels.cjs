// Idle reels playtest: before the first spin, the six one-line slot families (Triple Seven, Nudge Reels, Crown Wild Triple, Bell Bonus,
// Star Double, Two Reel) show a fixed sample row from their own strip (seven, bar, bell; two reels: seven, bar) instead of blank cards with a
// dash. Each sample is labelled as not spun yet, carries no win or lose class and no result text, and the first spin replaces it. Checks each
// route and its Boost twin at 390 by 844 px.
// Usage: node tools/playtest/idle-reels.cjs     (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
// game: the route id; reel: the reel cell class; sample: the symbols the idle reels must show, left to right
const GAMES = [
  ['triple', 'tr-reel', ['seven', 'bar', 'bell']],
  ['nudge', 'tr-reel', ['seven', 'bar', 'bell']],
  ['wildtriple', 'ww-reel', ['seven', 'bar', 'bell']],
  ['bellbonus', 'bb-reel', ['seven', 'bar', 'bell']],
  ['stardouble', 'sd-reel', ['seven', 'bar', 'bell']],
  ['tworeel', 'tw-reel', ['seven', 'bar']],
];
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
    for (const [id, reel, sample] of GAMES) {
      for (const route of [id, id + 'boost']) {
        const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('section.game', { timeout: 15000 });
        await page.waitForTimeout(400);
        const seen = failures.length;
        const before = await page.evaluate((cls) => {
          const cells = [...document.querySelectorAll('section.game .' + cls)];
          const imgs = cells.map((c) => c.querySelector('img'));
          const msg = document.querySelector('.dice-message');
          return {
            cells: cells.length,
            alts: imgs.map((i) => (i ? i.alt : null)),
            loaded: imgs.map((i) => (i ? i.complete && i.naturalWidth > 0 : false)),
            msgClass: msg ? msg.className : '',
            msgText: msg ? msg.textContent : '',
            markers: document.querySelectorAll('section.game .win, section.game .lose, section.game .done').length,
            dashes: cells.filter((c) => c.textContent.trim() === '—').length,
          };
        }, reel);
        checked++;
        const want = sample.map((s) => 'Not spun yet: ' + s);
        if (before.cells !== sample.length) failures.push(`${route}: ${before.cells} reels, want ${sample.length}`);
        else if (JSON.stringify(before.alts) !== JSON.stringify(want)) failures.push(`${route}: idle reels read ${JSON.stringify(before.alts)}, want ${JSON.stringify(want)}`);
        else if (before.loaded.some((ok) => !ok)) failures.push(`${route}: a sample symbol did not load (${before.loaded.join(',')})`);
        if (before.dashes) failures.push(`${route}: ${before.dashes} reel(s) still show a dash`);
        if (before.markers || /\b(win|lose)\b/.test(before.msgClass)) failures.push(`${route}: reads as spun before the first spin (${before.msgClass}, ${before.markers} result marker(s))`);
        if (failures.length === seen) console.log(`ok: ${route} shows ${sample.join(' ')} before the first spin`);
        // the first spin replaces the sample: no "not spun yet" label may remain once the reels have stopped
        await page.locator('section.game button', { hasText: /^Spin$/ }).first().click();
        await page.waitForTimeout(2500);
        const after = await page.evaluate((cls) => [...document.querySelectorAll('section.game .' + cls + ' img')].map((i) => i.alt), reel);
        if (after.some((a) => /^Not spun yet/.test(a))) failures.push(`${route}: a sample label survives the first spin (${after.join(', ')})`);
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
  console.log('all idle reels shown');
});
