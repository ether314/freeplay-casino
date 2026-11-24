// Checks the lobby's hover tick fires once per tile the mouse enters, not on every move: crossing three tiles plays three ticks, and
// moving inside one tile plays none more. Serves the repo on a free port for the run only. Usage: node tools/playtest/hovertick.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.addInitScript(() => { window.__sfxLog = []; });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    await page.waitForTimeout(900);
    await page.evaluate(async () => { const A = await import('/js/audio.js'); A.setSoundOn(true); });
    const tiles = page.locator('a.tile');
    // the tiles sit below the first screen: scroll each into view before finding its centre
    const centre = async (i) => { await tiles.nth(i).scrollIntoViewIfNeeded(); const b = await tiles.nth(i).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const ticks = () => page.evaluate(() => window.__sfxLog.filter((c) => c.name === 'tick').length);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(200);
    const start = await ticks();
    for (const i of [0, 1, 2]) {
      const c = await centre(i);
      await page.mouse.move(c.x, c.y, { steps: 6 });
      await page.waitForTimeout(150);
    }
    const afterCrossing = await ticks() - start;
    // jiggle inside the last tile: no new tick
    const c2 = await centre(2);
    for (let k = 0; k < 5; k++) { await page.mouse.move(c2.x + k, c2.y + k, { steps: 2 }); await page.waitForTimeout(40); }
    const afterJiggle = await ticks() - start - afterCrossing;
    report.ticksForThreeTiles = afterCrossing;
    report.ticksWhileMovingInsideOneTile = afterJiggle;
    report.ok = afterCrossing === 3 && afterJiggle === 0 && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
