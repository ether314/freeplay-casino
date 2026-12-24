// The Lucky Wheel's lacquer face (assets/wheel/face.webp, tools/assets/wheel-face.py; art lane, 2026-12-24).
//
//   node tools/playtest/wheel-face.cjs
//
// It proves, on the real page at 1280 px:
//   - the face picture came back 200 and lies over the stage's SVG, and once it has loaded the drawn wedges are gone (the gold edge lines stay);
//   - the picture's colors sit on the game's own odds: at the middle of every SEGMENTS wedge the picture's pixel is nearest to that wedge's color
//     in js/games/wheel.js (read from the file, so a changed table fails until the face is rebuilt);
//   - NEGATIVE: with the picture absent (a request for a missing copy), the drawn wedges stay, so the wheel still shows its odds.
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
      const out = [];
      let start = 0;
      for (let i = 0; i < count.length; i++) {
        const span = (count[i] / 100) * 360;
        const mid = (start + span / 2 - 90) * Math.PI / 180;
        // sample at 45% of the lip's radius, where even a 1% wedge is a few pixels wide
        const r = 0.45 * 0.84 * c.width / 2;
        const x = Math.round(c.width / 2 + r * Math.cos(mid));
        const y = Math.round(c.height / 2 + r * Math.sin(mid));
        const d = g.getImageData(x, y, 1, 1).data;
        out.push([d[0], d[1], d[2], d[3]]);
        start += span;
      }
      return { w: c.width, px: out };
    }, segments.map((s) => s.chance));
    const bad = [];
    if (page.hits['/assets/wheel/face.webp'] !== 200) bad.push(`face.webp came back ${page.hits['/assets/wheel/face.webp']}`);
    if (!dom.image) bad.push('no face image in the wheel SVG');
    if (dom.wedges !== 0) bad.push(`${dom.wedges} drawn wedges still in the SVG after the face loaded`);
    if (dom.seams !== segments.length) bad.push(`${dom.seams} gold edge lines, expected ${segments.length}`);
    if (page.errs.length) bad.push('page errors: ' + page.errs.join(' | '));
    pixels.px.forEach((p, i) => {
      if (p[3] < 250) { bad.push(`wedge ${i} sampled transparent`); return; }
      let best = -1;
      let bestD = Infinity;
      segments.forEach((s, j) => {
        const d = Math.hypot(p[0] - s.rgb[0], p[1] - s.rgb[1], p[2] - s.rgb[2]);
        if (d < bestD) { bestD = d; best = j; }
      });
      if (best !== i) bad.push(`wedge ${i} (${segments[i].chance}%) is nearest to wedge ${best} at [${p.slice(0, 3)}]`);
    });
    if (bad.length) fail(`wheel face: ${bad.join('; ')}`);
    else ok(`wheel face: picture ${pixels.w} px, ${segments.length} wedges match the odds, drawn wedges gone, ${dom.seams} edge lines`);
    await page.close();
  }

  // 3: NEGATIVE, the picture is missing: the drawn wedges stay and the page reports no error
  {
    hidden.add('/assets/wheel/face.webp');
    const page = await open(1280, 900);
    const dom = await page.evaluate(() => {
      const svg = document.querySelector('.wheel-svg');
      return svg ? svg.querySelectorAll('path[fill^="url(#wa-s"]').length : -1;
    });
    if (dom !== segments.length) fail(`without the picture, ${dom} drawn wedges, expected ${segments.length}`);
    else ok(`wheel face missing: the ${dom} drawn wedges stay as the fallback`);
    if (page.errs.length) fail('page errors without the picture: ' + page.errs.join(' | '));
    await page.close();
    hidden.delete('/assets/wheel/face.webp');
  }

  await browser.close();
  server.close();
  if (failures.length) { console.log(`${failures.length} failure(s)`); process.exit(1); }
  console.log('all checks passed');
});
