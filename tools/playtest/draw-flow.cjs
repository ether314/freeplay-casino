// Plays the games whose action button is Draw (Suit Hunt, Ace or King, Top Card, Ace Hunt, ...): 12 rounds each.
// The default IDS covers every Draw route, including Ace Hunt and Top Card and their boosts. Usage: node tools/playtest/draw-flow.cjs,
// or IDS=suithunt,aceorking node tools/playtest/draw-flow.cjs   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = '/home/user/freeplay-casino';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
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
    for (const id of (process.env.IDS || 'suithunt,aceorking,acehunt,acehuntboost,topcard,topcardboost,aceorkingboost,suithuntboost').split(',')) {
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(700);
      await page.locator('.chip.c100').first().click({ timeout: 1500 }).catch(() => {});
      const msgs = [];
      for (let i = 0; i < 12; i++) {
        await page.waitForFunction(() => !document.querySelector('.bw'), null, { timeout: 15000 }).catch(() => {}); // a big-win banner covers the table until it leaves
        const draw = page.locator('button', { hasText: /^\s*Draw\s*$/ }).first();
        if (!(await draw.isEnabled({ timeout: 500 }).catch(() => false))) { msgs.push('DRAW DISABLED at ' + i); break; }
        await draw.click({ timeout: 1500 });
        await page.waitForTimeout(900);
        const m = (await page.locator('.dice-message').first().textContent().catch(() => '')) || '';
        msgs.push(m.slice(0, 90));
      }
      out[id] = { rounds: msgs.length, tail: msgs.slice(-3), errors };
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
});
