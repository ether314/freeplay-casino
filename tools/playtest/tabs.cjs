// Reads the lobby's tab labels and the Player-favoured tab's tile and BOOSTED badge counts. Usage: node tools/playtest/tabs.cjs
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
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('button, a')].map((e) => e.textContent.trim()).filter((t) => /games|Slots|Table games|Player-favoured|Free play|Arcade/i.test(t) && t.length < 40));
    console.log(JSON.stringify([...new Set(tabs)]));
    const favoured = page.locator('button', { hasText: /^Player-favoured/ }).first();
    if (await favoured.count()) {
      await favoured.click();
      await page.waitForTimeout(500);
      const n = await page.evaluate(() => document.querySelectorAll('a.tile').length);
      const badges = await page.evaluate(() => [...document.querySelectorAll('a.tile')].map((t) => (t.querySelector('.badge') || {}).textContent || '').filter((b) => b === 'BOOSTED').length);
      console.log('Player-favoured tab: tiles', n, '| BOOSTED badges', badges);
    }
  } finally { await browser.close(); server.close(); }
});
