// Captures the rendered Blackjack table with a forced, good-looking hand (K♠ Q♥ against a 6♥, the shoe of `crypto.getRandomValues` = 1884 every draw)
// for the lobby card (art lane, 2026-12-14). The crop and the webp are tools/assets/blackjack-cover.py.
//   node tools/assets/blackjack-cover.cjs <out.png>      (needs Playwright with Chromium; about 20 seconds)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(b); } }); });
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((value) => {
    crypto.getRandomValues = (buf) => { buf.fill(value); return buf; };
    // the table's small jitter (card angles, chip turn) comes from Math.random: seeded, so the same picture comes out every time (tools/playtest/cover-fresh.py)
    let seed = value;
    Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) { return real.call(this, type, /webgl/.test(type) ? { ...(attrs || {}), preserveDrawingBuffer: true } : attrs); };
  }, 1884);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 120)));
  await page.goto(`http://127.0.0.1:${port}/#/blackjack`);
  await page.waitForSelector('.felt.is3d .bj3d canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);
  // a 25-token stack on the table first, then deal
  const chip = page.locator('.chip, [data-chip]').nth(1);
  if (await chip.count()) await chip.click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.locator('button:has-text("Deal")').first().click({ timeout: 5000 }).catch((e) => console.log('deal click', String(e).slice(0, 100)));
  await page.waitForTimeout(6500);
  const felt = page.locator('.felt.is3d');
  console.log('felt box', JSON.stringify(await felt.boundingBox()));
  await felt.screenshot({ path: process.argv[2] });
  await browser.close(); server.close(); console.log('done');
});
