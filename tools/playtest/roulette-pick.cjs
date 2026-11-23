// Plays European Roulette (one spot, Spin) and Pick a Three of Ten (three numbers, Draw) for 8 rounds each. Usage: node tools/playtest/roulette-pick.cjs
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
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  const waitIdle = (page, label) => page.waitForFunction((l) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === l); return b && !b.disabled; }, label, { timeout: 12000 }).catch(() => {});
  try {
    // European Roulette
    {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/roulette', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const msgs = [];
      for (let i = 0; i < 8; i++) {
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        const spots = page.locator('.spot:not([disabled])');
        const n = await spots.count();
        await spots.nth(i % Math.max(1, n)).click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Spin\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await waitIdle(page, 'Spin');
        const t = (await page.locator('.rl-result').first().textContent().catch(() => '')) + ' | ' + ((await page.locator('.rl-msg').first().textContent().catch(() => '')) || '');
        msgs.push(t.slice(0, 90));
      }
      out.roulette = { msgs: msgs.slice(-3), errors };
      await page.close();
    }
    // Pick a Three of Ten, and its boost
    for (const id of ['pickthree', 'pickthreeboost']) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const msgs = [];
      for (let i = 0; i < 8; i++) {
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        const free = page.locator('.ck-num[aria-pressed="false"]:not([disabled])');
        for (let k = 0; k < 3; k++) await free.nth(k).click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Draw\s*$/ }).first().click({ timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(1500);
        await waitIdle(page, 'Draw');
        const t = (await page.locator('.dice-message').first().textContent().catch(() => '')) || '';
        msgs.push(t.slice(0, 80));
      }
      out[id] = { msgs: msgs.slice(-3), errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
