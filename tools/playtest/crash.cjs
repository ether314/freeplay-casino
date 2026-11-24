// Plays Crash and Crash Boost: each round clears the bet, sets 100 and an auto cash out at 1.5×, bets, and waits for
// the round to settle. 12 rounds each; reports the results counted from the message, the last two messages and page errors.
// Usage: node tools/playtest/crash.cjs   (needs Playwright with Chromium)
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
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  try {
    for (const id of ['crash', 'crashboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const msgs = [];
      for (let i = 0; i < 12; i++) {
        await page.locator('button', { hasText: /^\s*Clear\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('button.crash-auto', { hasText: '1.5×' }).first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('button.btn-primary:not(.crash-cash)', { hasText: /^\s*Bet\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        // The Bet button is hidden while a round runs and shown again once it settles (a bust settles at once).
        await page.waitForFunction(() => {
          const b = document.querySelector('button.btn-primary:not(.crash-cash)');
          return !!b && !b.hidden;
        }, null, { timeout: 20000 }).catch(() => {});
        msgs.push(((await page.locator('.crash-message').first().textContent().catch(() => '')) || '').slice(0, 90));
      }
      const results = msgs.filter((m) => /Cashed out at|Crashed at|Busted/.test(m)).length;
      const cashed = msgs.filter((m) => /Cashed out at/.test(m)).length;
      const lost = msgs.filter((m) => /Crashed at|Busted/.test(m)).length;
      out[id] = { rounds: msgs.length, results, cashed, lost, tail: msgs.slice(-2), errors };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
