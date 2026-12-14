// Captures the felt of six table and card games in play, for their lobby cards (art lane, 2026-12-14). Each game is played once with a seeded random
// stream (every crypto.getRandomValues draw comes from one fixed generator), so a capture is the same hand every time. The cards are composed into
// covers by tools/assets/table-covers.py.
//   node tools/assets/table-covers.cjs <out dir> [--only baccarat,hilo]     (needs Playwright with Chromium; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
// id: [the element to capture, the seed, whether to press the primary button once first]
const GAMES = {
  baccarat: ['.bac-felt', 11, true],
  dragontiger: ['.dt-felt', 5, true],
  hilo: ['.hl-felt', 8, true],
  threecard: ['.tcp-felt', 4, true],
  roulette: ['.rl-top', 1, false],
  bridgehands: ['.bhd-board', 7, true],
};
const out = process.argv[2];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : Object.keys(GAMES);
if (!out) { console.log('usage: node tools/assets/table-covers.cjs <out dir>'); process.exit(2); }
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
    const [sel, seed, press] = GAMES[id];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
    await ctx.addInitScript((s) => {
      let a = s >>> 0; // mulberry32: the same stream every time
      const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0); };
      crypto.getRandomValues = (b) => { for (let i = 0; i < b.length; i++) b[i] = next(); return b; };
    }, seed);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(id, 'pageerror', String(e).slice(0, 100)));
    await page.goto(`http://127.0.0.1:${port}/#/${id}`);
    await page.waitForTimeout(2500);
    if (press) await page.locator('.game button.btn-primary').first().click({ timeout: 4000 }).catch((e) => console.log(id, 'no primary', String(e).slice(0, 60)));
    await page.waitForTimeout(press ? 5500 : 800);
    await page.locator(sel).first().screenshot({ path: path.join(out, `${id}.png`) });
    console.log('captured', id);
    await ctx.close();
  }
  await browser.close();
  server.close();
});
