// Presses the enabled action buttons and taps the play area of the free-play routes the smoke test leaves untouched.
// Usage: IDS=gembreaker,bingo node tools/playtest/freeplay.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = '/home/user/freeplay-casino';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const IDS = (process.env.IDS || 'gembreaker,bingo,marbles,penalty,gemswap,pachinko,coinpusher').split(',');
const LABELS = ['Launch', 'Call', 'Auto call', 'New card', 'Start race', 'Hint', 'New board', 'Drop a ball', 'Drop a coin', 'Reset the counts', 'Clear the shelf', 'New game'];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  try {
    for (const id of IDS) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      let pressed = 0;
      for (let round = 0; round < 10; round++) {
        for (const label of LABELS) {
          const b = page.locator('button', { hasText: new RegExp('^\\s*' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') }).first();
          if (await b.isVisible({ timeout: 200 }).catch(() => false) && await b.isEnabled({ timeout: 200 }).catch(() => false)) {
            await b.click({ timeout: 1000 }).catch(() => {}); pressed++;
          }
        }
        const area = page.locator('canvas, .board, .shelf, .stage, .goal, .pitch, .pins, .tiles, .grid, .gem-board').first();
        if (await area.isVisible({ timeout: 200 }).catch(() => false)) {
          const box = await area.boundingBox().catch(() => null);
          if (box) { await page.mouse.click(box.x + box.width * ((round * 37) % 90 + 5) / 100, box.y + box.height * ((round * 23) % 80 + 10) / 100); pressed++; }
        }
        await page.waitForTimeout(700);
      }
      await page.waitForTimeout(1500);
      out[id] = { pressed, errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
