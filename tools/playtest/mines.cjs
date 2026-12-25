// Plays Mines and Mines Boost: each round sets a stake, starts, reveals two cells and cashes out (or hits a mine). 12 rounds per
// route, reports the last messages and any page errors. Usage: node tools/playtest/mines.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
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
    for (const id of ['mines', 'minesboost']) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const msgs = [];
      for (let i = 0; i < 12; i++) {
        await page.locator('button', { hasText: /^\s*Clear\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Start\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(300);
        await page.locator('.mn-cell').nth(i % 25).click({ timeout: 1500 }).catch(() => {});
        await page.locator('.mn-cell').nth((i + 7) % 25).click({ timeout: 1500 }).catch(() => {});
        await page.locator('button', { hasText: /^\s*Cash out\s*$/ }).first().click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(700);
        msgs.push(((await page.locator('.dice-message').first().textContent().catch(() => '')) || '').slice(0, 90));
      }
      out[id] = { rounds: msgs.length, tail: msgs.slice(-2), errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
