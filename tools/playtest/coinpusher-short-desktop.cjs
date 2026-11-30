// The Coin Pusher's Drop a coin button is in view on a short desktop screen (art lane, round one hundred and twenty-two, item WC).
// At full size the button sits at 769 to 829 px: half cut at 1280 by 800, and fully below 1366 by 768. css/arcade.css zooms the screen to 0.85
// from 901 px wide and up to 920 px high, so the button sits at 667 to 718 px at those sizes. This opens the screen at each size and checks that
// the button's bottom edge is inside the viewport, and that the phone width and the 1920 by 1080 screen are not zoomed.
//
// Usage: node tools/playtest/coinpusher-short-desktop.cjs     (from the repo root; exits 1 on a failure; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  fs.readFile(f, (err, data) => { if (err) { res.statusCode = 404; return res.end(); } res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(data); });
});

// [width, height, expected zoom]: the zoomed sizes are the desktop ones up to 920 px high; the rest are not zoomed
const SIZES = [[1280, 720, '0.85'], [1280, 800, '0.85'], [1366, 768, '0.85'], [1440, 900, '0.85'], [1920, 1080, '1'], [390, 844, '1']];

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  for (const [w, h, wantZoom] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.goto(`${base}#/coinpusher`, { waitUntil: 'load' });
    await page.waitForSelector('.game .btn-primary', { timeout: 8000 });
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const drop = [...document.querySelectorAll('.game button')].find((b) => (b.textContent || '').trim() === 'Drop a coin');
      const game = document.querySelector('.game.coinpusher');
      return { bottom: drop ? Math.round(drop.getBoundingClientRect().bottom) : null, zoom: game ? getComputedStyle(game).zoom : null };
    });
    // a desktop size up to 920 px high is zoomed; anything else is not
    const zoomOk = wantZoom === '1' ? (r.zoom === '1' || r.zoom === 'normal') : r.zoom === wantZoom;
    const inView = r.bottom !== null && r.bottom <= h;
    // the phone is not in view at its bottom edge by design of its own layout, so it is only reported
    const pass = w === 390 ? zoomOk : (inView && zoomOk);
    if (!pass) failed++;
    console.log(`${w}x${h}`.padEnd(11), `Drop bottom ${r.bottom} px`.padEnd(24), `zoom ${r.zoom}`.padEnd(12), pass ? 'ok' : 'FAIL');
    await page.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? `\n${failed} size(s) failed` : '\nall sizes pass (390 by 844 is reported, not gated: its Drop sits partly below the fold by its own layout)');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('failed:', e.message); process.exit(1); });
