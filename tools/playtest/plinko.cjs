// Plays Plinko and Plinko Boost: each round sets a risk, a row count and a one-token stake, drops a ball and waits for it to land. 12 rounds
// per route, reports messages and errors (a round whose ball does not land, or a bucket row that does not match the rows, is an error). Usage: node tools/playtest/plinko.cjs   (needs Playwright with Chromium)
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
    for (const id of ['plinko', 'plinkoboost']) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const msgs = [];
      for (let i = 0; i < 12; i++) {
        // each round picks a risk and a row count in turn, bets one token and waits for the ball to land (the result line names a multiplier)
        await page.selectOption('select[aria-label="Risk"]', ['low', 'medium', 'high'][i % 3]).catch((e) => errors.push('risk: ' + e.message.split('\n')[0]));
        await page.selectOption('select[aria-label="Rows"]', String(8 + ((i * 5) % 9))).catch((e) => errors.push('rows: ' + e.message.split('\n')[0]));
        await page.locator('input[aria-label^="Bet amount"]').fill('1').catch((e) => errors.push('amount: ' + e.message.split('\n')[0]));
        await page.locator('input[aria-label^="Bet amount"]').blur().catch(() => {});
        await page.locator('button', { hasText: /^\s*Bet\s*$/ }).first().click({ timeout: 1500 }).catch((e) => errors.push('bet: ' + e.message.split('\n')[0]));
        await page.waitForFunction(() => { const m = document.querySelector('.dice-message'); return m && /\d×/.test(m.textContent || '') && !document.querySelector('select[aria-label="Rows"]').disabled; }, null, { timeout: 15000 }).catch(() => errors.push('round ' + i + ': the ball did not land'));
        const line = ((await page.locator('.dice-message').first().textContent().catch(() => '')) || '').slice(0, 90);
        const buckets = await page.locator('.plk-bucket').count();
        const rowsNow = Number(await page.locator('select[aria-label="Rows"]').inputValue());
        if (buckets !== rowsNow + 1) errors.push(`round ${i}: ${buckets} buckets for ${rowsNow} rows`);
        msgs.push(line);
      }
      const wins = msgs.filter((m) => /You win/.test(m)).length;
      out[id] = { rounds: msgs.length, wins, tail: msgs.slice(-2), errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(Object.values(out).some((r) => r.errors.length || r.rounds !== 12) ? 1 : 0); // exit 1 on any error (since 2026-12-14)
});
