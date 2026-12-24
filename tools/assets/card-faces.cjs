// Writes the drawn faces of the cards to PNG files (art lane, 2026-12-15), for tools/assets/flagship-covers.py: js/card-art.js draws each face on a canvas
// (cardFaceCanvas, the drawing every card game's cards wear), so a lobby cover can show any hand without playing the game until it deals one.
//   node tools/assets/card-faces.cjs <out dir>            writes <out dir>/<rank><suit>.png (rank A 2-10 J Q K, suit s h d c) and back.png, 512 by 716 (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const OUT = process.argv[2];
if (!OUT) { console.log('usage: node tools/assets/card-faces.cjs <out dir>'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  if (req.url === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>faces</title>'); return; }
  fs.readFile(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])), (e, b) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(req.url.split('?')[0])] || 'application/octet-stream' }); res.end(b);
  });
});
server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
  const all = await page.evaluate(async () => {
    const m = await import('/js/card-art.js');
    const out = {};
    const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
    for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) {
      for (const [k, glyph] of Object.entries(SUITS)) out[r + k] = m.cardFaceCanvas(r, glyph).toDataURL('image/png');
    }
    await m.loadCardBack(); // the rendered back (assets/cards/back.webp), as the games draw it
    out.back = m.cardBackCanvas().toDataURL('image/png');
    return out;
  });
  for (const [k, url] of Object.entries(all)) fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', Object.keys(all).length, 'faces', errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await browser.close();
  server.close();
  process.exit(errs.length ? 1 : 0);
});
