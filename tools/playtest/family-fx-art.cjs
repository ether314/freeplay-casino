// The pictures of the family win moments (assets/family/fx-<kind>.webp, css/fx-families.css, js/fx-families.js), in a real browser.
// Serves the repo on a free port under the hosted headers and checks:
//   - each sprite, decoded, fills its box: the box of its visible pixels spans at least 88% of the width and of the height (the spark
//     is a star whose points do not reach the foot), so a blank or shrunken render fails;
//   - the card has a gold rim on all four sides and the tile a white one along its foot, where its face is coloured;
//   - on the site, each family's pieces show the sprite once it has loaded, at the CSS box size;
//   - with the sprites blocked, each piece keeps its CSS-drawn form and asks for no picture, so a win is never invisible.
// Usage: node tools/playtest/family-fx-art.cjs      (needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
// family: its piece and the piece's CSS box
const PIECES = { cards: ['card', 34, 48], dice: ['die', 22, 22], wheels: ['light', 10, 10], slots: ['bar', 46, 9], arcade: ['spark', 12, 12], numbers: ['tile', 28, 28] };

const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: what one sprite shows. The box of its visible pixels as shares of the picture, and the pixel just inside each of its
// four edges, along the middle row and column.
async function look(kind) {
  const img = new Image();
  img.src = `/assets/family/fx-${kind}.webp`;
  try { await img.decode(); } catch { return null; }
  const cv = document.createElement('canvas');
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  const { width: w, height: h } = cv;
  const d = g.getImageData(0, 0, w, h).data;
  const px = (x, y) => Array.from(d.slice((y * w + x) * 4, (y * w + x) * 4 + 4));
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px(x, y)[3] < 32) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // one pixel further in than the first nearly opaque one: clear of the antialiased edge
  const inward = (n, at) => { for (let i = 0; i < n - 1; i++) if (at(i)[3] > 200) return at(i + 1); return [0, 0, 0, 0]; };
  const mx = w >> 1, my = h >> 1;
  return {
    wide: x1 < 0 ? 0 : (x1 - x0 + 1) / w,
    high: y1 < 0 ? 0 : (y1 - y0 + 1) / h,
    edges: { left: inward(w, (i) => px(i, my)), right: inward(w, (i) => px(w - 1 - i, my)), top: inward(h, (i) => px(mx, i)), foot: inward(h, (i) => px(mx, h - 1 - i)) },
  };
}

// In the page: the first piece of each family's win moment, as the browser draws it.
async function pieces(families) {
  const fx = await import('/js/fx-families.js');
  return families.map((family) => {
    const layer = fx.celebrate(document.getElementById('main'), family, 'small');
    const el = layer && layer.firstElementChild;
    if (!el) return { family };
    const s = getComputedStyle(el);
    const out = { family, art: el.classList.contains('fxf-art'), image: s.backgroundImage, colour: s.backgroundColor, width: s.width, height: s.height };
    layer.remove();
    return out;
  });
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const blocked of [false, true]) {
      const page = await browser.newPage();
      if (blocked) await page.route('**/assets/family/fx-*.webp', (route) => route.abort());
      await page.goto(url, { waitUntil: 'networkidle' });
      for (const p of await page.evaluate(pieces, Object.keys(PIECES))) {
        const [kind, w, h] = PIECES[p.family];
        const name = `${p.family} (sprites ${blocked ? 'blocked' : 'served'})`;
        if (p.image === undefined) { check(false, `${name}: no piece was shown`); continue; }
        check(p.width === `${w}px` && p.height === `${h}px`, `${name}: the piece is ${p.width} x ${p.height}, not ${w}x${h}`);
        if (blocked) {
          check(!p.art && !p.image.includes('url('), `${name}: the piece asks for the picture that is not there`);
          check(p.image.includes('gradient') || !/rgba\(0, 0, 0, 0\)|transparent/.test(p.colour), `${name}: the piece draws nothing`);
        } else {
          check(p.art && p.image.includes(`/assets/family/fx-${kind}.webp`), `${name}: the piece does not show fx-${kind}.webp (${p.image.slice(0, 80)})`);
        }
      }
      if (!blocked) {
        for (const [kind] of Object.values(PIECES)) {
          const got = await page.evaluate(look, kind);
          if (!got) { check(false, `fx-${kind}.webp does not decode`); continue; }
          const pct = (v) => Math.round(v * 100);
          check(got.wide >= 0.88 && got.high >= 0.88, `fx-${kind}.webp fills only ${pct(got.wide)}% x ${pct(got.high)}% of its box`);
          if (kind === 'card') {
            for (const [side, [r, gr, b]] of Object.entries(got.edges)) check(r > 110 && r - b > 50 && gr - b > 25, `fx-card.webp has no gold rim on the ${side}: rgb(${r}, ${gr}, ${b})`);
          }
          if (kind === 'tile') {
            const [r, gr, b] = got.edges.foot;
            check(Math.min(r, gr, b) > 200, `fx-tile.webp has no white rim along its foot: rgb(${r}, ${gr}, ${b})`);
          }
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) {
    console.log(`family-fx-art: ${problems.length} problem(s)`);
    for (const p of problems) console.log(` - ${p}`);
    process.exit(1);
  }
  console.log('family-fx-art: ok (6 sprites fill their boxes, served and blocked)');
})().catch((e) => { console.error(e); process.exit(1); });
