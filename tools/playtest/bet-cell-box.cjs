// The Gem Rush bet cell's coin picture at its rendered size (art lane, queue 428 item 8).
//
// The bet coin is a pseudo-element of the cell (`.machine-gem-rush .hud-cell.bet::before`, 30 CSS px square, css/scene.css). On windows up
// to 740 px high the stage is zoomed (0.65), so the coin's CSS width is not its drawn width, and picture-sizes.cjs reads the cell's box, not
// the coin's. This check paints the coin solid red (the picture is hidden for the measurement), screenshots the cell at the view's density,
// and reads the red pixels' extent: that extent is the coin's drawn box in device px. It removes the stack-1 and stack-3 classes so the base
// rule applies (the five-coin stack, shown above a bet of 1000), and it reads which coin copy the page fetched.
//
// Usage: node tools/playtest/bet-cell-box.cjs                        (default views below)
//        VIEWS="1280x720@1.5,1366x768@1" node tools/playtest/bet-cell-box.cjs
// Exit 0 always: a measurement. Each row prints the cell's CSS width, the coin's drawn device px, the copy fetched and its ratio.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const DEFAULT_VIEWS = '1280x720@1,1280x720@1.5,1366x768@1,1366x768@1.5,1280x800@1,1280x800@1.5,1920x1080@1,1920x1080@1.5';
const views = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@([\d.]+)$/.exec(v.trim());
  if (!m) throw new Error(`bad view ${v}: use WxH@DPR`);
  return { w: +m[1], h: +m[2], dpr: +m[3] };
});
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

// the red extent of a PNG (base64), in its own pixels
async function redExtent(page, b64) {
  return page.evaluate(async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
    for (let y = 0; y < c.height; y++) {
      for (let i = 0; i < c.width; i++) {
        const k = (y * c.width + i) * 4;
        if (d[k] > 200 && d[k + 1] < 60 && d[k + 2] < 60 && d[k + 3] > 200) {
          if (i < minX) minX = i;
          if (i > maxX) maxX = i;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return maxX < 0 ? null : { w: maxX - minX + 1, h: maxY - minY + 1, x: minX, y: minY };
  }, 'data:image/png;base64,' + b64);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let rows = 0;
  for (const v of views) {
    const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.dpr });
    const page = await ctx.newPage();
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const cell = page.locator('.machine-gem-rush .hud-cell.bet').first();
    if (!(await cell.count())) { console.log(`${v.w}x${v.h}@${v.dpr}: no bet cell on the slots route`); await ctx.close(); continue; }
    await page.evaluate(() => {
      const c = document.querySelector('.machine-gem-rush .hud-cell.bet');
      c.classList.remove('stack-1', 'stack-3');
    });
    // let the browser pick and fetch the base copy for this density before the coin is painted over
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const c = document.querySelector('.machine-gem-rush .hud-cell.bet');
      const r = c.getBoundingClientRect();
      const copies = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /coin-stack/.test(n)).map((n) => n.split('/').pop());
      return { cssW: c.offsetWidth, rectW: +r.width.toFixed(2), zoom: +(r.width / c.offsetWidth).toFixed(3), copies };
    });
    await page.addStyleTag({ content: '.machine-gem-rush .hud-cell.bet::before { background: #ff0000 !important; background-image: none !important; animation: none !important; }' });
    await page.waitForTimeout(150);
    const png = await cell.screenshot();
    const red = await redExtent(page, png.toString('base64'));
    const copy = info.copies.find((n) => /coin-stack-\d+\.webp$/.test(n)) || '(none fetched)';
    const copyPx = +((/coin-stack-(\d+)\.webp$/.exec(copy) || [0, 0])[1]);
    const drawn = red ? red.w : null;
    const ratio = drawn && copyPx ? (copyPx / drawn).toFixed(2) : 'n/a';
    console.log(`${v.w}x${v.h}@${v.dpr}: cell ${info.cssW} CSS px, zoom ${info.zoom}; coin drawn ${drawn ?? 'not found'} x ${red ? red.h : '?'} device px; copy ${copy} (${ratio} times)`);
    rows++;
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(`bet cell box: ${rows} views measured`);
});
