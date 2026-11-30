// The big-win banner's ribbon at four screens (art lane, round 184, item HJ). The banner is shown with the game's own winBanner (js/fx.js);
// the ribbon (`.bw-inner::before`, css/app.css) is drawn at 112 percent of the banner's width. At each screen this reads the ribbon file the
// browser fetched, decodes it, and compares its width with the ribbon's drawn device width. A ribbon under 0.9 times is soft and fails; over
// 1.5 times is reported (bytes only). Before HJ the 2x phones drew the 1280 px copy at 2.06 times.
//
// Usage: node tools/playtest/bigwin-ribbon.cjs     (exit 0 when no ribbon is soft)
// Headless, about a minute (four page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [['320 by 568 at 2x', 320, 568, 2], ['390 by 844 at 2x', 390, 844, 2], ['390 by 844 at 3x', 390, 844, 3], ['768 by 1024 at 2x', 768, 1024, 2], ['1024 by 768 at 2x', 1024, 768, 2], ['1280 by 800 at 2x', 1280, 800, 2], ['1280 by 800 at 3x', 1280, 800, 3], ['1280 by 800 at 1x', 1280, 800, 1], ['1024 by 768 at 1x', 1024, 768, 1], ['844 by 390 at 3x', 844, 390, 3], ['568 by 320 at 1x', 568, 320, 1], ['844 by 390 at 2x', 844, 390, 2], ['568 by 320 at 2x', 568, 320, 2]];  // the two 2x windows were added in round 198 (item GT) // the sideways 3x and the short 1x windows were added in round 196 (item FZ) // the two 1x desktops were added in round 189 (item KP)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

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
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const ribbons = [];
    page.on('request', (r) => { if (/ribbon[^/]*\.webp$/.test(r.url())) ribbons.push(r.url().split('/').pop()); });
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    await page.evaluate(async () => { const fx = await import('/js/fx.js'); fx.winBanner('BIG WIN', 500); });
    await page.waitForSelector('.bw-inner', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const drawn = await page.evaluate(() => {
      const inner = document.querySelector('.bw-inner');
      return inner ? Math.round(inner.getBoundingClientRect().width * 1.12 * (window.devicePixelRatio || 1)) : null;
    });
    const file = ribbons[ribbons.length - 1];
    const fileW = file ? await page.evaluate(async (f) => { const i = new Image(); i.src = 'assets/machine/' + f; await i.decode(); return i.naturalWidth; }, file) : null;
    await page.close();
    const name = label;
    if (errors.length) { fails++; console.log(`${name}: page errors ${errors.join(' | ')}  FAIL`); }
    if (!drawn || !file) { fails++; console.log(`${name}: the banner or its ribbon did not appear  FAIL`); continue; }
    readings++;
    const ratio = fileW / drawn;
    // under 0.9 times the lane judges the picture by its PSNR at the drawn size (tools/assets/ribbon-640.py --psnr), bar 39 dB
    let soft = ratio < SOFT;
    let why = '';
    if (soft) {
      const db = Number(/PSNR ([0-9.]+)/.exec(execFileSync('python3', [path.join(ROOT, 'tools', 'assets', 'ribbon-640.py'), '--psnr', file, String(drawn)], { cwd: ROOT, encoding: 'utf8' }))[1]);
      why = `, under 0.9: PSNR ${db.toFixed(2)} dB at the drawn size (bar 39)`;
      soft = db < 39;
    }
    if (soft) fails++;
    const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
    console.log(`${name}: ${file} at ${fileW} px for ${drawn} device px, ${ratio.toFixed(2)} times${note}${why}  ${soft ? 'FAIL' : 'ok'}`);
  }
  console.log(`\n${readings} ribbons read, ${fails} failing. Soft below ${SOFT} times; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
