// Forces a Hold & Win bonus on the 3D Vault Rush by queueing reel stops with 8 coins (STOPS), then screenshots every half second
// through the spin and the feature into OUT. Usage: OUT=frames FRAMES=48 node tools/playtest/bonus.cjs   (needs Playwright with Chromium)
const http = require('http'); const fs = require('fs'); const path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'); const OUT = process.env.OUT || path.join(require('os').tmpdir(), 'freeplay-frames');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
const ROUTE = process.env.ROUTE || 'vaultrush';
const STOPS = JSON.parse(process.env.STOPS || '[2,1,21,11,10]');
const FRAMES = Number(process.env.FRAMES || 48);
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(); const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await page.locator('.chip.c500, button:has-text("+")').first().click().catch(() => {});
    await page.evaluate((stops) => {
      const orig = crypto.getRandomValues.bind(crypto);
      window.__q = stops.slice();
      crypto.getRandomValues = (a) => { if (window.__q.length && a instanceof Uint32Array) { a[0] = window.__q.shift(); return a; } return orig(a); };
    }, STOPS);
    await page.locator('button', { hasText: /^\s*spin\s*$/i }).first().click();
    const t0 = Date.now();
    for (let i = 0; i < FRAMES; i++) {
      await page.screenshot({ path: `${OUT}/f${String(i).padStart(2, '0')}.png` });
      await page.waitForTimeout(500);
    }
    const left = await page.evaluate(() => (window.__q || []).length);
    console.log('queue left:', left, '| elapsed s:', ((Date.now() - t0) / 1000).toFixed(1));
    console.log('balance:', await page.locator('.bal-num').textContent());
  } catch (e) { console.log('FAILED', e.message); }
  finally { await browser.close(); server.close(); console.log('errors:', errors.length ? errors.slice(0, 5) : 'none'); }
});
