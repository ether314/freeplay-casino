// Presses Space on each route in IDS and reports whether a round started. Usage: IDS=lowthree,dicerun node tools/playtest/space.cjs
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
  const out = {};
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    for (const id of IDS) {
      const errors = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(600);
      await page.locator('.chip.c500').first().click({ timeout: 800 }).catch(() => {});
      const before = (await page.locator('.dice-message').first().textContent().catch(() => '')) || '';
      await page.mouse.click(5, 5); // move focus off any button so Space reaches the page hotkey
      await page.keyboard.press('Space');
      await page.waitForTimeout(350);
      const after = (await page.locator('.dice-message').first().textContent().catch(() => '')) || '';
      out[id] = { started: before !== after, before: before.slice(0, 40), after: after.slice(0, 40), errors };
    }
  } finally { await browser.close(); server.close(); }
  const notStarted = Object.entries(out).filter(([, v]) => !v.started).map(([k]) => k);
  console.log(`checked ${Object.keys(out).length}; Space started a round on ${Object.keys(out).length - notStarted.length}`);
  console.log('did not start:', JSON.stringify(notStarted));
  console.log(JSON.stringify(out, null, 0).slice(0, 2400));
});
