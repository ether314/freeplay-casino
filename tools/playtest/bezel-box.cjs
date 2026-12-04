// The Gem Rush reel window's bezel at its drawn size, read in the page (art lane, queue 428 item 9).
//
// The bezel is a border image on `.machine-gem-rush .frame::after` (css/scene.css): `border: 9px` over the copy's `35 / 9px` slice. The stage
// zooms on short windows (`.stage.machine-gem-rush`: 0.65 to 740 px high, 0.70 to 800, 0.80 to 900, 1.0 from 901; min-width 901), and
// CSS zoom scales the border's width with it. So the ring is 9 CSS px times the zoom times the density, and the whole copy draws at
// 480 times that over 35 (123.43 times zoom times density, whatever the copy's width). This check paints the ring solid red (the picture
// is hidden for the measurement), screenshots the frame, and reads the red run across the middle of its left edge. That run is the ring's
// thickness in device px; D = 480 * thickness / 35 is the drawn size of the whole copy. It also reads which bezel copy the page fetched.
//
// Usage: node tools/playtest/bezel-box.cjs                    (default views below)
//        VIEWS="1280x720@2,1920x1080@1" node tools/playtest/bezel-box.cjs
// Exit 0 always: a measurement. Each row prints the stage's zoom, the ring's device px, D, the expected D (123.43 x zoom x density), and the
// copy fetched with its ratio to D.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const DEFAULT_VIEWS = '1280x720@1,1280x720@2,1280x800@1.5,1280x900@2,1280x1000@1,1920x1080@1,1920x1080@2,1920x1080@3,390x844@3';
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
    if (err) { console.log(`404: ${req.url}`); res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

// the length of the red run that starts at the first red pixel of the middle row, in the screenshot's own device px
async function redRun(page, b64) {
  return page.evaluate(async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const y = Math.floor(c.height / 2);
    const d = x.getImageData(0, y, c.width, 1).data;
    const red = (i) => d[i * 4] > 200 && d[i * 4 + 1] < 60 && d[i * 4 + 2] < 60 && d[i * 4 + 3] > 200;
    let start = -1;
    for (let i = 0; i < c.width; i++) { if (red(i)) { start = i; break; } }
    if (start < 0) return null;
    let n = 0;
    while (start + n < c.width && red(start + n)) n++;
    return n;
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
    const frame = page.locator('.machine-gem-rush .frame').first();
    if (!(await frame.count())) { console.log(`${v.w}x${v.h}@${v.dpr}: no reel frame on the slots route`); await ctx.close(); continue; }
    // let the browser pick and fetch the bezel copy for this density before the ring is painted over
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const st = document.querySelector('.stage.machine-gem-rush');
      const r = st.getBoundingClientRect();
      const copies = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /window-bezel/.test(n)).map((n) => n.split('/').pop());
      return { zoom: +(r.width / st.offsetWidth).toFixed(3), copies };
    });
    await page.addStyleTag({ content: '.machine-gem-rush .frame::after { border-image: none !important; border-color: #ff0000 !important; }' });
    await page.waitForTimeout(150);
    const png = await frame.screenshot();
    const t = await redRun(page, png.toString('base64'));
    const copy = info.copies.find((n) => /window-bezel(-\d+)?\.webp$/.test(n)) || '(none fetched)';
    const copyPx = +((/window-bezel(?:-(\d+))?\.webp$/.exec(copy) || [0, 480])[1] || 480);
    const D = t ? +((480 * t) / 35).toFixed(1) : null;
    const expected = +(123.43 * info.zoom * v.dpr).toFixed(1);
    // the ratio is on the expected box: a ring of fractional thickness reads a whole device px low (5 for 5.85), so the measured D under-reads
    const ratio = (copyPx / expected).toFixed(2);
    console.log(`${v.w}x${v.h}@${v.dpr}: zoom ${info.zoom}; ring ${t ?? 'not found'} device px; whole copy drawn ${D ?? '?'} device px (expected ${expected}); copy ${copy} (${ratio} times the expected box)`);
    rows++;
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(`bezel box: ${rows} views measured`);
});
