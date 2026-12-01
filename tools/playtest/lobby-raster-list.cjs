// The lobby's raster pictures and the device width each is drawn at (art lane, round 190, item KU). At 390 by 844 at 3x, 1280 by 800 at 1x and
// 1280 by 800 at 2x, after the page is scrolled to its end, this lists every decoded raster picture (webp, png, jpg) the page shows, with the
// file's path relative to the page and its drawn device width. The list is JSON lines, one per picture and screen, for
// tools/assets/lobby-raster-psnr.py, which measures each copy against its source at the drawn size (bar 39 dB). SVG pictures are vector and
// are not listed.
//
// Usage: node tools/playtest/lobby-raster-list.cjs > lobby-raster.jsonl     (headless, about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
// SCREENS=land runs the sideways phone instead (844 by 390 at 2x and at 3x; round 195, item FW); SCREENS=short1x the short 1x window (round 196, item FX); SCREENS=short2x the short 2x window (round 197, item GR); SCREENS=wide2x the wide 2x desktops (1920 by 1080 and 2560 by 1440 at 2x; round 218, item NQ)
const SCREENS = process.env.SCREENS === 'land'
  ? [['844 by 390 at 2x', 844, 390, 2], ['844 by 390 at 3x', 844, 390, 3]]
  : process.env.SCREENS === 'short1x'
  ? [['568 by 320 at 1x', 568, 320, 1]]
  : process.env.SCREENS === 'short2x'
  ? [['568 by 320 at 2x', 568, 320, 2]]
  : process.env.SCREENS === 'wide2x'
  ? [['1920 by 1080 at 2x', 1920, 1080, 2], ['2560 by 1440 at 2x', 2560, 1440, 2]]
  : process.env.SCREENS === 'wide1x'
  ? [['1920 by 1080 at 1x', 1920, 1080, 1], ['2560 by 1440 at 1x', 2560, 1440, 1]]
  : process.env.SCREENS === 'phone3x'
  ? [['412 by 915 at 3x', 412, 915, 3], ['430 by 932 at 3x', 430, 932, 3]]
  : process.env.SCREENS === 'tablet2x'
  ? [['820 by 1180 at 2x', 820, 1180, 2], ['1024 by 1366 at 2x', 1024, 1366, 2]]
  : process.env.SCREENS === 'narrow2x'
  ? [['320 by 568 at 2x', 320, 568, 2]]
  : [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 1x', 1280, 800, 1], ['1280 by 800 at 2x', 1280, 800, 2]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [label, w, h, dpr] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    for (let y = 0; y < 16; y++) { await page.evaluate(() => window.scrollBy(0, 600)); await page.waitForTimeout(250); }
    await page.waitForTimeout(1200);
    const rows = await page.evaluate(() => {
      const out = [];
      const dpr = window.devicePixelRatio || 1;
      for (const img of document.images) {
        if (!img.complete || !img.naturalWidth) continue;
        const r = img.getBoundingClientRect();
        if (r.width < 4) continue;
        const cur = img.currentSrc || img.src;
        const rel = decodeURIComponent(new URL(cur).pathname).replace(/^\//, '');
        if (!/\.(webp|png|jpe?g)$/i.test(rel)) continue;
        out.push({ rel, drawn: Math.round(r.width * dpr * 10) / 10 });
      }
      // a background picture (the crest is a pseudo-element's background): read the image-set's file from computed styles
      for (const el of document.querySelectorAll('.art-machine')) {
        const r = el.getBoundingClientRect();
        if (r.width < 4) continue;
        const bg = getComputedStyle(el, '::before').backgroundImage;
        const m = /url\("?([^")]+)"?\)/.exec(bg || '');
        if (!m) continue;
        const rel = decodeURIComponent(new URL(m[1], location.href).pathname).replace(/^\//, '');
        const before = getComputedStyle(el, '::before');
        const bw = parseFloat(before.width) * (r.width / (el.offsetWidth || 1)) * dpr;
        if (bw >= 4 && /\.(webp|png|jpe?g)$/i.test(rel)) out.push({ rel, drawn: Math.round(bw * 10) / 10 });
      }
      return out;
    });
    await page.close();
    const seen = new Set();
    for (const r of rows) {
      const key = r.rel + '@' + r.drawn;
      if (seen.has(key)) continue;
      seen.add(key);
      console.log(JSON.stringify({ screen: label, rel: r.rel, drawn: r.drawn }));
    }
  }
  await browser.close();
  server.close();
  process.exit(0);
});
