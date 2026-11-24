// Plays Coin Streak Boost: each round sets a stake, starts the climb, climbs one rung and cashes out.
// 12 rounds, reports messages and errors. Usage: node tools/playtest/coinstreakboost.cjs   (needs Playwright with Chromium)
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
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + '#/coinstreakboost', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const msgs = [];
    for (let i = 0; i < 12; i++) {
      await page.locator('button', { hasText: /^\s*Clear\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
      await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
      await page.locator('button', { hasText: /^\s*Start\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
      // One rung, then cash out: a flip holds half the time, so about half the rounds pay.
      const climb = page.locator('button', { hasText: /^\s*Climb\s*$/ }).first();
      if (await climb.isEnabled({ timeout: 300 }).catch(() => false)) {
        await climb.click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      // Wait (up to about 3 s) for Cash out to become enabled, or for the rung to give way, before clicking it.
      const cash = page.locator('button', { hasText: /^\s*Cash out\s*$/ }).first();
      for (let w = 0; w < 15; w++) {
        if (await cash.isEnabled({ timeout: 200 }).catch(() => false)) break;
        const t = (await page.locator('.dice-message').first().textContent().catch(() => '')) || '';
        if (/gave way/.test(t)) break;
        await page.waitForTimeout(200);
      }
      if (await cash.isEnabled({ timeout: 300 }).catch(() => false)) await cash.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(900);
      msgs.push(((await page.locator('.dice-message').first().textContent().catch(() => '')) || '').slice(0, 80));
    }
    const results = msgs.filter((m) => /held|gave way|cash|win|Not this time|keep/i.test(m)).length;
    const wins = msgs.filter((m) => /You win/.test(m)).length;
    out.coinstreakboost = { rounds: msgs.length, results, wins, tail: msgs.slice(-2), errors };
    await page.close();
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
