// Loads each route in IDS at 320px wide and reports sideways overflow. Usage: IDS=dice,slots node tools/playtest/narrow.cjs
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
const IDS = (process.env.IDS || '').split(',').filter(Boolean);
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const result = {};
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    for (const id of IDS) {
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(450);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      result[id] = over;
    }
  } finally { await browser.close(); server.close(); }
  const bad = Object.entries(result).filter(([, v]) => v > 0);
  console.log(`checked ${Object.keys(result).length} routes at 320px; with sideways overflow: ${bad.length}`);
  for (const [id, v] of bad) console.log('  OVERFLOW', id, v + 'px');
});
