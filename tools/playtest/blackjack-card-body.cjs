// The Blackjack lobby card's 3D body (art lane, round 187, item JP). The body is the card's `::before` (css/scene.css, `.art.art-bj .mini-card.mini-3d`):
// it sits 18 px out on each side and 22 px below the card, and its picture is stretched over that box (`background-size: 100% 100%`).
// At 1280 by 800 at 1x and 2x this reads the picture the browser fetched (blackjack-card-128 at 1x, blackjack-card-256 at 2x) and compares its
// width with the drawn device width. The drawn width is the `::before`'s layout width (computed style) times the card's transform scale
// (its bounding rect over its layout width) times the device pixel ratio, because the lobby scales the cards. A picture under 0.9 times is soft
// and fails unless its PSNR against the PNG render at that size is 39 dB or more (the lane's premise: 0.9 to 1.5 times, or 39 dB);
// over 1.5 times is reported (bytes only).
//
// Usage: node tools/playtest/blackjack-card-body.cjs     (exit 0 when the body's picture is 0.9 to 1.5 times its drawn width)
// Headless, about a minute (two page loads).
const { execFileSync } = require('child_process');
// the PSNR of a body picture against its PNG render at the drawn width, over the lobby's dark ground (art lane, round 204, item ZQ)
function psnrAt(copyRel, drawnPx) {
  const code = `
import sys, math
from PIL import Image
copy, src, w = sys.argv[1], sys.argv[2], int(sys.argv[3])
G = (30, 20, 40)
def over(im):
    bg = Image.new("RGBA", im.size, G + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")
def sc(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
a = over(sc(Image.open(src).convert("RGBA"), w))
b = over(sc(Image.open(copy).convert("RGBA"), w))
da, db = a.tobytes(), b.tobytes()
mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
print(99 if mse == 0 else round(10 * math.log10(255 * 255 / mse), 2))
`;
  return parseFloat(execFileSync('python3', ['-c', code, 'assets/machine/' + copyRel, 'assets/machine/blackjack-card.png', String(Math.round(drawnPx))], { cwd: ROOT }).toString());
}
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [['1280 by 800 at 1x', 1280, 800, 1], ['1280 by 800 at 2x', 1280, 800, 2]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let fails = 0, readings = 0;
  for (const [label, w, h, dpr] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const files = [];
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (/blackjack-card[^/]*\.webp$/.test(r.url())) files.push(r.url().split('/').pop()); });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    // scroll the lobby's tiles into view, so the Blackjack tile's card has its layout
    for (let y = 0; y < 12; y++) { await page.evaluate(() => window.scrollBy(0, 600)); await page.waitForTimeout(300); }
    await page.waitForTimeout(1000);
    const row = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.art-bj .mini-card.mini-3d')].find((c) => c.getBoundingClientRect().width > 4);
      if (!card) return null;
      const r = card.getBoundingClientRect();
      const layoutW = card.offsetWidth;
      const scale = layoutW ? r.width / layoutW : 1;
      const beforeW = parseFloat(getComputedStyle(card, '::before').width);
      const dpr = window.devicePixelRatio || 1;
      return { drawn: beforeW * scale * dpr, cardCss: Math.round(r.width) };
    });
    const file = files[files.length - 1];
    const fileW = file ? await page.evaluate(async (f) => { const i = new Image(); i.src = 'assets/machine/' + f; await i.decode(); return i.naturalWidth; }, file) : null;
    await page.close();
    if (errors.length) { fails++; console.log(`${label}: page errors ${errors.join(' | ')}  FAIL`); }
    if (!row || !file || !fileW) { fails++; console.log(`${label}: the Blackjack card or its body picture did not appear  FAIL`); continue; }
    readings++;
    const drawn = Math.round(row.drawn * 10) / 10;
    const ratio = fileW / drawn;
    const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
    let soft = ratio < SOFT;
    let psnrNote = '';
    if (soft) {
      const p = psnrAt(file, drawn);
      if (p >= 39) { soft = false; psnrNote = `, under ${SOFT} times but ${p} dB at ${Math.round(drawn)} px: passes the premise's 39 dB alternative`; }
      else psnrNote = `, ${p} dB at ${Math.round(drawn)} px: under the 39 dB alternative too`;
    }
    if (soft) fails++;
    console.log(`${label}: card ${row.cardCss} CSS px, body ${file} at ${fileW} px for ${drawn} device px, ${ratio.toFixed(2)} times${note}${psnrNote}  ${soft ? 'FAIL' : 'ok'}`);
  }
  console.log(`\n${readings} body pictures read, ${fails} failing. Soft below ${SOFT} times unless 39 dB at the drawn size; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
