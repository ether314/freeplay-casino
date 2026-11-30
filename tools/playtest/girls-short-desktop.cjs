// The Pretty Girls SPIN button is in view on a short desktop screen (art lane, round one hundred and twenty-two, item WB).
// At full size the SPIN ends at 903 px, below the fold at 1280 by 800 and 1366 by 768. css/girls.css zooms the stage to 0.8 from 761 to 920 px
// high and to 0.7 up to 760 px high, on desktop widths only. This opens the screen at each size and checks that the SPIN's bottom edge is inside
// the viewport, and that the phone width is not zoomed.
//
// Usage: node tools/playtest/girls-short-desktop.cjs     (from the repo root; exits 1 on a failure; about a minute)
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

// [width, height] of the viewport; the screen is opened, the SPIN button is read
const SIZES = [[1280, 720], [1280, 800], [1366, 768], [1280, 900], [1440, 900], [1920, 1080], [390, 844]];

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.goto(`${base}#/girls`, { waitUntil: 'load' });
    await page.waitForSelector('.game .btn-spin', { timeout: 6000 });
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const spin = document.querySelector('.game .btn-spin').getBoundingClientRect();
      const stage = document.querySelector('.stage.girls');
      return { bottom: Math.round(spin.bottom), zoom: stage ? getComputedStyle(stage).zoom : null, vh: window.innerHeight };
    });
    const inView = r.bottom <= h;
    // the phone width must not be zoomed; the desktop sizes must be (0.7 or 0.8)
    const zoomOk = w <= 900 ? (r.zoom === '1' || r.zoom === 'normal') : (['0.7', '0.8'].includes(r.zoom) || h > 920);
    const pass = inView && zoomOk;
    if (!pass) failed++;
    console.log(`${w}x${h}`.padEnd(11), `SPIN bottom ${r.bottom} px`.padEnd(24), `zoom ${r.zoom}`.padEnd(12), pass ? 'ok' : 'FAIL');
    await page.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? `\n${failed} size(s) failed` : '\nall sizes pass');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('failed:', e.message); process.exit(1); });
