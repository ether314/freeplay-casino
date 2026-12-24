// The card rows' wooden rail (css/feltskin.css) is a border picture that reaches inside the row's box. This measures, on every card-row game, how far a dealt
// card crosses the rail's inner edge, and fails on a dealt card drawn under 40 px wide (unreadable).
//   node tools/playtest/card-rail.cjs [--ids a,b] [--widths 390,320] [--height 844] [--slack 1]
// Exits 1 if any card crosses the edge by more than --slack px.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);

/** Every game that draws a `.hl-row`, from the game files, with its Boost if the lobby has one. */
function rowGames() {
  const main = fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');
  return fs.readdirSync(path.join(ROOT, 'js', 'games'))
    .filter((f) => f.endsWith('.js') && fs.readFileSync(path.join(ROOT, 'js', 'games', f), 'utf8').includes('hl-row'))
    .flatMap((f) => [f.slice(0, -3), f.slice(0, -3) + 'boost'])
    .filter((id) => new RegExp(`id: '${id}'`).test(main));
}

(async () => {
  const ids = arg('--ids', '') ? arg('--ids', '').split(',') : rowGames();
  const widths = arg('--widths', '390,320').split(',').map(Number);
  const slack = Number(arg('--slack', '1'));
  const server = http.createServer((req, res) => {
    let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}/#/`;
  const browser = await chromium.launch();
  const found = [];
  let measured = 0;
  const queue = widths.flatMap((w) => ids.map((id) => [id, w]));
  async function worker() {
    for (;;) {
      const job = queue.shift();
      if (!job) return;
      const [id, width] = job;
      const context = await browser.newContext({ viewport: { width, height: Number(arg('--height', '844')) } });
      const page = await context.newPage();
      try {
        await page.goto(base + id, { waitUntil: 'load' });
        await page.waitForSelector('.game .hl-row', { timeout: 10000 });
        await page.waitForTimeout(500);
        const go = page.locator('.game button.btn-primary:not([disabled])').first();
        if (await go.count()) { await go.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(1800); }
        const r = await page.evaluate(() => {
          const over = { top: -99, right: -99, bottom: -99, left: -99 };
          let cards = 0, narrowest = 999;
          for (const row of document.querySelectorAll('.game .hl-row')) {
            if (row.closest('.felt')) continue;
            const s = getComputedStyle(row);
            if (s.borderImageSource === 'none') continue;
            const zoom = row.getBoundingClientRect().width / (row.offsetWidth || 1) || 1;
            // a border-image width or outset lists top, right, bottom and left the way margin does
            const four = (v) => { const [t, r = t, b = t, l = r] = v.split(' ').map(parseFloat); return { top: t, right: r, bottom: b, left: l }; };
            const width = four(s.borderImageWidth), outset = four(s.borderImageOutset);
            const reach = (side) => (width[side] - outset[side]) * zoom;
            const box = row.getBoundingClientRect();
            for (const card of row.querySelectorAll('.hl-card')) {
              const c = card.getBoundingClientRect();
              if (!c.height) continue;
              cards++;
              narrowest = Math.min(narrowest, c.width);
              over.top = Math.max(over.top, box.top + reach('top') - c.top);
              over.right = Math.max(over.right, c.right - (box.right - reach('right')));
              over.bottom = Math.max(over.bottom, c.bottom - (box.bottom - reach('bottom')));
              over.left = Math.max(over.left, box.left + reach('left') - c.left);
            }
          }
          const px = (v) => (v === -99 ? 0 : Math.round(v));
          return { cards, narrowest: Math.round(narrowest), top: px(over.top), right: px(over.right), bottom: px(over.bottom), left: px(over.left) };
        });
        measured += r.cards;
        if (r.cards && r.narrowest < 40) found.push(`${id} @${width}: a card is drawn ${r.narrowest} px wide`);
        const worst = ['top', 'right', 'bottom', 'left'].filter((k) => r[k] > slack);
        if (worst.length) found.push(`${id} @${width}: a card crosses the rail by ${worst.map((k) => `${r[k]} px at the ${k}`).join(', ')}`);
      } catch (e) {
        found.push(`${id} @${width}: ${e.message.split('\n')[0].slice(0, 80)}`);
      }
      await context.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await browser.close();
  server.close();
  found.sort();
  console.log(found.join('\n'));
  console.log(`CARD RAIL: ${ids.length} games, ${widths.join(' and ')} px, ${measured} cards measured, ${found.length} findings`);
  process.exit(found.length ? 1 : 0);
})();
