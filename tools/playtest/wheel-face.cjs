// The Lucky Wheel's lacquer face (assets/wheel/face.webp, tools/assets/wheel-face.py; art lane, 2026-12-24).
//
//   node tools/playtest/wheel-face.cjs
//
// It proves, on the real page at 1280 px:
//   - the face picture came back 200 and lies over the stage's SVG, and once it has loaded the drawn wedges are gone (the gold edge lines stay);
//   - the picture's colors are the game's own, on the game's own odds: in the middle of every SEGMENTS wedge, at 0.6 of the slice radius (where
//     the face's hub-to-edge shade is neutral), the pixel is within 20 (RGB distance) of that wedge's color in js/games/wheel.js (read from the
//     file, so a changed table fails until the face is rebuilt), and the face is darker toward the hub;
//   - there is no seam: just either side of every slice edge the pixel is one of the two neighbouring colors or a blend of them;
//   - NEGATIVE: with the pictures absent (face.webp and rim.webp answer 404), both failed <image> elements are gone, so no broken-image icon
//     covers the wheel, and the drawn wedges stay and are visible, so the wheel still shows its odds.
// Exit 1 on any failure. About half a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const hidden = new Set();
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  if (hidden.has(p)) { res.writeHead(404); return res.end(); }
  fs.readFile(path.join(ROOT, p), (e, d) => {
    if (e) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
});

// the wheel's odds, read from the game's own file (the same rows the face was built from)
function readSegments() {
  const text = fs.readFileSync(path.join(ROOT, 'js', 'games', 'wheel.js'), 'utf8');
  const block = text.slice(text.indexOf('export const SEGMENTS'));
  const rows = [...block.slice(0, block.indexOf('];')).matchAll(/chance:\s*(\d+).*?color:\s*'(#[0-9a-fA-F]{6})'/g)];
  return rows.map((m) => ({ chance: Number(m[1]), rgb: [1, 3, 5].map((i) => parseInt(m[2].slice(i, i + 2), 16)) }));
}

const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const segments = readSegments();
  const browser = await chromium.launch();
  async function open(w, h) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    await page.goto(`http://localhost:${port}/#/wheel`);
    await page.waitForTimeout(1500);
    return page;
  }

  // 1 and 2: the picture loads, the drawn wedges come away, and the picture matches the odds
  {
    const page = await open(1280, 900);
    const dom = await page.evaluate(() => {
      const svg = document.querySelector('.wheel-svg');
      return {
        image: !!svg && !!svg.querySelector('image[href="assets/wheel/face.webp"]'),
        wedges: svg ? svg.querySelectorAll('path[fill^="url(#wa-s"]').length : -1,
        seams: svg ? svg.querySelectorAll(':scope > g > line').length : -1,
      };
    });
    const pixels = await page.evaluate(async (count) => {
      const img = new Image();
      img.src = 'assets/wheel/face.webp';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      // a pixel at `turn` degrees clockwise from 12 o'clock and `at` of the slice radius
      const sample = (turn, at) => {
        const a = (turn - 90) * Math.PI / 180;
        const r = at * 0.84 * c.width / 2;
        return [...g.getImageData(Math.floor(c.width / 2 + r * Math.cos(a)), Math.floor(c.height / 2 + r * Math.sin(a)), 1, 1).data];
      };
      const mids = [];
      const inner = [];
      const edges = [];
      let start = 0;
      for (let i = 0; i < count.length; i++) {
        const span = (count[i] / 100) * 360;
        mids.push(sample(start + span / 2, 0.6));
        inner.push(sample(start + span / 2, 0.45));
        // either side of the wedge's leading edge, between the moldings
        for (const at of [0.45, 0.6, 0.75]) {
          for (const off of [-0.6, -0.3, -0.15, 0, 0.15, 0.3, 0.6]) edges.push({ i, at, off, p: sample(start + off, at), flat: sample(start + span / 2, at) });
        }
        start += span;
      }
      // the color of each wedge at the radii the edges are read at
      const at = {};
      let from = 0;
      for (let i = 0; i < count.length; i++) {
        const span = (count[i] / 100) * 360;
        at[i] = { 0.45: sample(from + span / 2, 0.45), 0.6: sample(from + span / 2, 0.6), 0.75: sample(from + span / 2, 0.75) };
        from += span;
      }
      return { w: c.width, mids, inner, edges: edges.map((e) => ({ i: e.i, at: e.at, off: e.off, p: e.p, a: at[(e.i + count.length - 1) % count.length][e.at], b: at[e.i][e.at] })) };
    }, segments.map((s) => s.chance));
    const bad = [];
    if (page.hits['/assets/wheel/face.webp'] !== 200) bad.push(`face.webp came back ${page.hits['/assets/wheel/face.webp']}`);
    if (!dom.image) bad.push('no face image in the wheel SVG');
    if (dom.wedges !== 0) bad.push(`${dom.wedges} drawn wedges still in the SVG after the face loaded`);
    if (dom.seams !== segments.length) bad.push(`${dom.seams} gold edge lines, expected ${segments.length}`);
    if (page.errs.length) bad.push('page errors: ' + page.errs.join(' | '));
    const sum = (p) => p[0] + p[1] + p[2];
    pixels.mids.forEach((p, i) => {
      if (p[3] < 250) { bad.push(`wedge ${i} sampled transparent`); return; }
      const d = Math.hypot(p[0] - segments[i].rgb[0], p[1] - segments[i].rgb[1], p[2] - segments[i].rgb[2]);
      if (d > 20) bad.push(`wedge ${i} (${segments[i].chance}%) is ${d.toFixed(0)} from its color, at [${p.slice(0, 3)}]`);
      if (sum(pixels.inner[i]) >= sum(p)) bad.push(`wedge ${i} is not darker toward the hub: [${pixels.inner[i].slice(0, 3)}] inside [${p.slice(0, 3)}]`);
    });
    // how far a pixel lies from the straight blend of the two colors that meet at the edge
    const offBlend = (p, a, b) => {
      const ab = [0, 1, 2].map((k) => b[k] - a[k]);
      const len = ab.reduce((n, v) => n + v * v, 0);
      const t = len ? Math.max(0, Math.min(1, [0, 1, 2].reduce((n, k) => n + (p[k] - a[k]) * ab[k], 0) / len)) : 0;
      return Math.hypot(...[0, 1, 2].map((k) => p[k] - a[k] - t * ab[k]));
    };
    const seamBad = pixels.edges.filter((e) => e.p[3] < 250 || offBlend(e.p, e.a, e.b) > 30);
    if (seamBad.length) bad.push(`${seamBad.length} seam pixel(s), first: edge of wedge ${seamBad[0].i} at ${seamBad[0].off} deg, radius ${seamBad[0].at}: [${seamBad[0].p.slice(0, 3)}]`);
    if (bad.length) fail(`wheel face: ${bad.join('; ')}`);
    else ok(`wheel face: picture ${pixels.w} px, ${segments.length} wedges in their SEGMENTS colors, no seams, drawn wedges gone, ${dom.seams} edge lines`);
    await page.close();
  }

  // 3: NEGATIVE, the pictures are missing: the failed images come away, the drawn wedges stay and the page reports no error
  {
    hidden.add('/assets/wheel/face.webp');
    hidden.add('/assets/wheel/rim.webp');
    const page = await open(1280, 900);
    const dom = await page.evaluate(() => {
      const svg = document.querySelector('.wheel-svg');
      if (!svg) return null;
      return {
        wedges: svg.querySelectorAll('path[fill^="url(#wa-s"]').length,
        broken: svg.querySelectorAll('image[href="assets/wheel/face.webp"], image[href="assets/wheel/rim.webp"]').length,
        rim: svg.querySelectorAll(':scope > circle[fill="url(#wa-rim)"]').length,
      };
    });
    if (!dom || page.hits['/assets/wheel/face.webp'] !== 404 || page.hits['/assets/wheel/rim.webp'] !== 404) fail('the negative case did not run: the pictures were not refused');
    else if (dom.broken) fail(`without the pictures, ${dom.broken} failed <image> element(s) stay over the wheel`);
    else if (dom.wedges !== segments.length || dom.rim !== 1) fail(`without the pictures, ${dom.wedges} drawn wedges (expected ${segments.length}) and ${dom.rim} drawn rim`);
    else ok(`wheel pictures missing: no broken image, the ${dom.wedges} drawn wedges and the drawn rim stay as the fallback`);
    if (page.errs.length) fail('page errors without the pictures: ' + page.errs.join(' | '));
    await page.close();
    hidden.clear();
  }

  await browser.close();
  server.close();
  if (failures.length) { console.log(`${failures.length} failure(s)`); process.exit(1); }
  console.log('all checks passed');
});
