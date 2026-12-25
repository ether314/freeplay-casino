// Marble Race idle board playtest (games lane): before the first race the five marbles sit on the track in their colors, the
// backed one is ringed, and Start race still releases the race. Checks the canvas pixels around each idle marble's spot.
// Usage: node tools/playtest/marbles-idle.cjs      (runs from any directory; serves this checkout; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const COLORS = ['#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b58cff'];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (c, m) => { if (!c) throw new Error(m); console.log('ok: ' + m); };
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + '#/marbles', { waitUntil: 'load' });
    await page.waitForSelector('.gs-canvas');
    await page.waitForFunction(() => (document.querySelector('.marbles .dice-message') || {}).textContent?.startsWith('Back a marble'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    // the canvas pixels in an 18 px box around each marble's idle spot, counted by how many are near that marble's color.
    // Tolerance 70 (not 40): the light Green and Blue marbles are shaded, so most of their pixels sit far from the flat pick color.
    // Measured on base d6c7a578b with this tolerance: 0 pixels for every marble, so the check of 10 per marble is not met without the change.
    const counts = await page.evaluate((cols) => {
      const cv = document.querySelector('.gs-canvas');
      const g = cv.getContext('2d');
      const k = cv.width / 360;
      const spot = (i) => ({ x: 100 + i * 12, y: 24 + (4 - i) * 12 });
      return cols.map((hex, i) => {
        const s = spot(i);
        const d = g.getImageData(Math.round((s.x - 9) * k), Math.round((s.y - 9) * k), Math.round(18 * k), Math.round(18 * k)).data;
        const n = parseInt(hex.slice(1), 16);
        const [r, gg, b] = [n >> 16, (n >> 8) & 255, n & 255];
        let hits = 0;
        for (let p = 0; p < d.length; p += 4) if (Math.hypot(d[p] - r, d[p + 1] - gg, d[p + 2] - b) < 70) hits++;
        return hits;
      });
    }, COLORS);
    check(counts.every((c) => c >= 10), 'the five marbles stand on the idle track in their colors before any race: ' + JSON.stringify(counts));
    // the ring round the backed marble: pale pixels on a circle of radius 12 round its spot (none before a pick)
    const ringOf = (i) => page.evaluate((idx) => {
      const cv = document.querySelector('.gs-canvas');
      const g = cv.getContext('2d');
      const k = cv.width / 360;
      const cx = 100 + idx * 12, cy = 24 + (4 - idx) * 12;
      let bright = 0;
      for (let a = 0; a < 360; a += 30) {
        const x = cx + 12 * Math.cos((a * Math.PI) / 180), y = cy + 12 * Math.sin((a * Math.PI) / 180);
        const [r, gg, b] = g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
        if (r > 200 && gg > 200 && b > 140) bright++;
      }
      return bright;
    }, i);
    check((await ringOf(3)) === 0, 'no ring round any marble before a pick');
    await page.getByRole('button', { name: 'Back the Blue marble' }).click();
    await page.waitForTimeout(300);
    const ring = await ringOf(3);
    check(ring >= 6, 'the backed Blue marble is ringed on the idle track (' + ring + ' of 12 ring points)');
    check((await ringOf(0)) === 0, 'the marbles not backed get no ring');
    await page.getByRole('button', { name: 'Start race' }).click();
    await page.waitForTimeout(200);
    const msg = await page.locator('.marbles .dice-message').textContent();
    check(msg === 'Off they go…', 'Start race still releases the race (message: ' + msg + ')');
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 2).join('; ') : ''));
  } finally { await browser.close(); server.close(); process.exit(ok ? 0 : 1); }
});
