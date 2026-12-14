// Captures the dealt cards of six card games, one picture per card, for their lobby covers (art lane, 2026-12-14). Each game is played once with a seeded
// random stream (every crypto.getRandomValues draw comes from one fixed generator), so a hand is the same every run. A card is photographed on its own
// at 4x with its corner radius, because the game draws the cards on a thin felt strip that does not crop to a cover; tools/assets/card-covers.py sets
// them on a felt of its own. Writes <out>/<id>-<n>.png and <out>/<id>.json (the card sizes and radii in CSS pixels).
//   node tools/assets/card-covers.cjs <out dir> [--only reddog,fivecard]     (needs Playwright with Chromium; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
// id: [the seed, the button that deals, the card selector]. The hands (seen on the page): reddog K♥ 7♥ J♣, fivecard A♥ 6♥ 2♠ 6♠ J♦, acehunt A♠, samecolor A♥ 6♥,
// suithunt K♦, letitride K♠ J♥ J♣.
const GAMES = {
  reddog: [23, 'Deal', '.hl-card'],
  fivecard: [12, 'Deal', '.hl-card'],
  acehunt: [7, 'Draw', '.hl-card'],
  samecolor: [12, 'Deal', '.hl-card'],
  suithunt: [10, 'Draw', '.hl-card'],
  letitride: [12, 'Deal', '.lr-card[data-cs]'],
};
const out = process.argv[2];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : Object.keys(GAMES);
if (!out) { console.log('usage: node tools/assets/card-covers.cjs <out dir>'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => {
    if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(b); }
  });
});
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const id of only) {
    const [seed, btn, sel] = GAMES[id];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 4 });
    await ctx.addInitScript((s) => {
      let a = s >>> 0; // mulberry32: the same stream every time
      const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0); };
      crypto.getRandomValues = (b) => { for (let i = 0; i < b.length; i++) b[i] = next(); return b; };
    }, seed);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(id, 'pageerror', String(e).slice(0, 100)));
    await page.goto(`http://127.0.0.1:${port}/#/${id}`);
    await page.waitForTimeout(2500);
    await page.locator(`.game button.btn-primary:has-text("${btn}")`).first().click({ timeout: 4000 }).catch((e) => console.log(id, 'no deal button', String(e).slice(0, 60)));
    await page.waitForTimeout(5500); // the flip-in has finished and the cards sit flat
    const cards = page.locator(`.game ${sel}`);
    const n = await cards.count();
    const meta = [];
    for (let i = 0; i < n; i++) {
      const c = cards.nth(i);
      const m = await c.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: r.width, h: r.height, radius: parseFloat(cs.borderTopLeftRadius) || 8, label: el.getAttribute('aria-label') || el.dataset.cs || '' }; });
      await c.screenshot({ path: path.join(out, `${id}-${i}.png`) });
      meta.push(m);
    }
    fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify(meta));
    console.log('captured', id, n, 'cards:', meta.map((m) => m.label).join(', '));
    await ctx.close();
  }
  await browser.close();
  server.close();
});
