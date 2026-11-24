// Checks that nothing in the lobby hero is cut off by the card's edge as it orbits.
//
// The hero card clips its 3D canvas (overflow hidden), and at desktop widths the canvas is a tall strip, so a model that swings too far is sliced by the edge. This
// loads the lobby at the given widths, samples the hero over one full orbit of the diamond (7.9 s), and counts the frames in which model-coloured pixels (the white diamond,
// the gold coin, the red ruby) touch any of the card's visible edges. The frames are analysed inside the page, so no image library is needed.
//
// The frames show only the canvas: the card's text and dotted border are hidden while they are sampled, so the touches counted are model pixels.
//
// Usage: node tools/assets/check-hero-orbit.cjs [--dpr=N] [width ...]      (default: 1280 800 390 320; --dpr sets the device pixel ratio, default 1)
// Exit code 1 if any frame touches an edge. Needs Playwright with Chromium (npm i -g playwright). Software WebGL makes this take about 15 s per width.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// runs in the page: how many of the PNG frames (base64) have model-coloured pixels in a 3 px band along a visible edge
function countTouches({ frames, bounds }) {
  const [L, T, R, B] = bounds.map((n) => Math.floor(n));
  const modelLike = (r, g, b) => Math.min(r, g, b) > 175 || (r > 200 && g > 140 && b < 110) || (r > 150 && g < 60 && b < 70);
  const touched = { left: 0, right: 0, top: 0, bottom: 0 };
  return Promise.all(frames.map((b64) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const R2 = Math.min(R, img.width), B2 = Math.min(B, img.height);
      const band = (x0, y0, x1, y1) => {
        const d = g.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (modelLike(d[i], d[i + 1], d[i + 2])) n++;
        return n >= 3;
      };
      resolve({ left: band(L, T, L + 3, B2), right: band(R2 - 3, T, R2, B2), top: band(L, T, R2, T + 3), bottom: band(L, B2 - 3, R2, B2) });
    };
    img.src = 'data:image/png;base64,' + b64;
  }))).then((rows) => { for (const r of rows) for (const k of Object.keys(touched)) if (r[k]) touched[k]++; return touched; });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  // --dpr=N sets the device pixel ratio (default 1); the widths are the other arguments
  const dprArg = process.argv.find((x) => x.startsWith("--dpr="));
  const dpr = dprArg ? +dprArg.slice(6) : 1;
  const widths = process.argv.slice(2).filter((x) => !x.startsWith("--")).map(Number).filter(Boolean);
  // --border: count the dotted border instead of the card's edge. The card's border is an 8 px inset with a 4 px dotted line (css/app.css, .hero-card::before), and the
  // check hides that line while it samples, so a model that crosses it is counted only with this option (art lane, 2026-11-24)
  const borderInset = process.argv.includes("--border") ? 8 : 0;
  let bad = 0;
  for (const width of widths.length ? widths : [1280, 800, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: dpr });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    // only the 3D canvas is visible in the frames: the card's text and its dotted border are drawn over the canvas, and they are not models (the border's
    // bulbs crossed the canvas's left edge, and the text reached it at 800 px; both were counted as touches on 2026-11-24)
    await page.addStyleTag({ content: '.hero-card::before, .hero-card > :not(.hero-3d) { visibility: hidden !important; }' });
    const geo = await page.evaluate((INSET) => {
      const card = document.querySelector('.hero-card').getBoundingClientRect();
      const cv = document.querySelector('.hero-3d').getBoundingClientRect();
      return { x: cv.x, y: cv.y, w: cv.width, h: cv.height, bounds: [Math.max(0, card.x + INSET - cv.x), Math.max(0, card.y + INSET - cv.y), Math.min(cv.width, card.x + card.width - INSET - cv.x), Math.min(cv.height, card.y + card.height - INSET - cv.y)] };
    }, borderInset);
    const frames = [];
    for (let i = 0; i < 40; i++) {
      frames.push((await page.screenshot({ clip: { x: geo.x, y: geo.y, width: geo.w, height: geo.h } })).toString('base64'));
      await page.waitForTimeout(200);
    }
    // the frames are device-pixel screenshots of CSS-pixel clips, so the bounds are scaled to device pixels (at 3x the edge bands sat inside the card otherwise)
    const touched = await page.evaluate(countTouches, { frames, bounds: geo.bounds.map((n) => n * dpr) });
    const total = touched.left + touched.right + touched.top + touched.bottom;
    bad += total;
    console.log(`${String(width).padStart(5)} px: ${total ? 'CUT OFF' : 'ok     '} frames touching a visible edge (of 40): left ${touched.left}, right ${touched.right}, top ${touched.top}, bottom ${touched.bottom}`);
    await page.close();
  }
  await browser.close();
  server.close();
  process.exit(bad ? 1 : 0);
});
