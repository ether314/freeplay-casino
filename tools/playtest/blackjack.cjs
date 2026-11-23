// Plays Blackjack for 10 hands: sets a bet, deals, then stands (or hits once if the hand is still open). Reports results and errors.
// Usage: node tools/playtest/blackjack.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const press = (page, label) => page.locator('button', { hasText: new RegExp('^\\s*' + label + '\\s*$') }).first();
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const errors = [];
  const results = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + '#/blackjack', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    for (let hand = 0; hand < 10; hand++) {
      await press(page, 'Clear').click({ timeout: 1500 }).catch(() => {});
      await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
      await press(page, 'Deal').click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(1500);
      for (let step = 0; step < 6; step++) {
        if (await press(page, 'Stand').isVisible({ timeout: 300 }).catch(() => false)) {
          await press(page, 'Stand').click({ timeout: 1500 }).catch(() => {});
          break;
        }
        await page.waitForTimeout(400);
      }
      await page.waitForTimeout(2500);
      results.push(((await page.locator('.bj-message').first().textContent().catch(() => '')) || '').slice(0, 70));
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify({ hands: results.length, errors, last: results.slice(-3) }, null, 1));
});
