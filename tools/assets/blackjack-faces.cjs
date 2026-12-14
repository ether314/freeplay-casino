// The faces of Blackjack's cards on the rendered table (art lane, 2026-12-14). js/bj3d.js draws each face on a canvas (cardFaceCanvas); this
// draws all 52 in a headless page and checks the court cards, which carry a figure since that day (they carried a letter and an emblem):
//   - every face is drawn, at the texture's size, with no page error;
//   - a court card reads the same either way up: its panel, turned half round, is itself (mean difference under 1 level). The buckle at the
//     waist is left out of that measure: it carries the suit, and the suit stands upright;
//   - it is a picture, not lettering: at least 30% of the panel is strongly coloured (the figures measure 40 to 61%; the letter-and-emblem
//     faces they replaced measured 8 to 25%);
//   - the jack, queen and king of a suit differ from each other, and a rank's four suits differ from each other.
//
// Usage: node tools/assets/blackjack-faces.cjs [--sheet FILE.png]      (about 10 seconds; exit 1 on a problem)
//   --sheet writes all 52 faces as one picture, four rows of thirteen, to look at.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SHEET = process.argv.includes('--sheet') ? process.argv[process.argv.indexOf('--sheet') + 1] : '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  if (req.url === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>faces</title>'); return; }
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
const COLOURED_MIN = 30; // percent of a court panel whose colour is strong (its channels 60 levels or more apart)
const BUCKLE = 30; // px: the radius, about the card's middle, that the either-way-up measure leaves out

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
  const out = await page.evaluate(async ([wantSheet, buckle]) => {
    const { cardFaceCanvas } = await import('/js/bj3d.js');
    const SUITS = ['♠', '♥', '♦', '♣'];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const faces = {};
    const sizes = new Set();
    for (const s of SUITS) for (const r of RANKS) { const c = cardFaceCanvas(r, s); faces[r + s] = c; sizes.add(c.width + 'x' + c.height); }
    const W = faces['K♠'].width; const H = faces['K♠'].height;
    // the court panel, a little inside its frame
    const box = [140, 100, W - 280, H - 200];
    const data = (c) => c.getContext('2d').getImageData(box[0], box[1], box[2], box[3]).data;
    const diff = (a, b, skip = 0) => {
      let t = 0; let n = 0;
      for (let y = 0; y < box[3]; y++) for (let x = 0; x < box[2]; x++) {
        if (skip && Math.hypot(box[0] + x - W / 2, box[1] + y - H / 2) < skip) continue;
        const i = (y * box[2] + x) * 4;
        t += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n++;
      }
      return t / n / 3;
    };
    const turned = (c) => { const t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d'); g.translate(W, H); g.rotate(Math.PI); g.drawImage(c, 0, 0); return t; };
    const courts = [];
    for (const s of SUITS) for (const r of ['J', 'Q', 'K']) {
      const d = data(faces[r + s]);
      let strong = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) >= 60) strong++;
      courts.push({ card: r + s, coloured: (100 * strong) / (d.length / 4), turned: diff(d, data(turned(faces[r + s])), buckle) });
    }
    const pairs = [];
    for (const s of SUITS) for (const [a, b] of [['J', 'Q'], ['Q', 'K'], ['J', 'K']]) pairs.push({ pair: a + s + ' ' + b + s, d: diff(data(faces[a + s]), data(faces[b + s])) });
    for (const r of ['J', 'Q', 'K']) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push({ pair: r + SUITS[i] + ' ' + r + SUITS[j], d: diff(data(faces[r + SUITS[i]]), data(faces[r + SUITS[j]])) });
    let sheet = '';
    if (wantSheet) {
      const k = 0.5; const cw = Math.round(W * k); const ch = Math.round(H * k);
      const cv = document.createElement('canvas'); cv.width = 13 * (cw + 8) + 8; cv.height = 4 * (ch + 8) + 8;
      const g = cv.getContext('2d'); g.fillStyle = '#17653f'; g.fillRect(0, 0, cv.width, cv.height);
      SUITS.forEach((s, y) => RANKS.forEach((r, x) => g.drawImage(faces[r + s], 8 + x * (cw + 8), 8 + y * (ch + 8), cw, ch)));
      sheet = cv.toDataURL('image/png');
    }
    return { count: Object.keys(faces).length, sizes: [...sizes], courts, pairs, sheet };
  }, [!!SHEET, BUCKLE]).catch((e) => ({ error: String(e.message || e) }));
  await browser.close();
  server.close();
  const fails = [];
  if (out.error) fails.push('the faces could not be drawn: ' + out.error.split('\n')[0]);
  else {
    if (out.count !== 52) fails.push(`${out.count} faces were drawn, expected 52`);
    if (out.sizes.length !== 1) fails.push(`the faces have ${out.sizes.length} sizes (${out.sizes.join(', ')})`);
    for (const c of out.courts) {
      if (c.turned > 1) fails.push(`${c.card} does not read the same either way up (its panel differs from itself turned round by ${c.turned.toFixed(2)} levels)`);
      if (c.coloured < COLOURED_MIN) fails.push(`${c.card}'s panel is ${c.coloured.toFixed(0)}% coloured (expected ${COLOURED_MIN}% or more: a figure, not lettering)`);
    }
    for (const p of out.pairs) if (p.d < 6) fails.push(`${p.pair} look alike (their panels differ by ${p.d.toFixed(1)} levels)`);
    if (SHEET) { fs.mkdirSync(path.dirname(path.resolve(SHEET)), { recursive: true }); fs.writeFileSync(SHEET, Buffer.from(out.sheet.split(',')[1], 'base64')); }
    const col = out.courts.map((c) => c.coloured);
    const pd = out.pairs.map((p) => p.d);
    console.log(`${out.count} faces at ${out.sizes.join(', ')}; court panels ${Math.min(...col).toFixed(0)} to ${Math.max(...col).toFixed(0)}% coloured, ${Math.max(...out.courts.map((c) => c.turned)).toFixed(2)} levels at most from themselves turned round; the closest two court cards differ by ${Math.min(...pd).toFixed(1)} levels (${out.pairs.find((p) => p.d === Math.min(...pd)).pair})`);
  }
  if (errs.length) fails.push('page error: ' + errs[0]);
  if (fails.length) { console.log('BLACKJACK FACES: ' + fails.length + ' problem(s)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('BLACKJACK FACES: clean');
});
