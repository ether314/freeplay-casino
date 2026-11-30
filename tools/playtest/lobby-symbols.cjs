// The lobby's symbol pictures (art lane, round one hundred and eighty, item EI): js/lobby.js draws each Gem Rush and Vault Rush symbol as an
// `img.sym3d` with a srcset of 144, 288 and 384 px copies. At three screens (390 by 844 at 3x, scrolled so the hidden tiles are visible,
// and 1280 by 800 at 1x and 2x) this reads each picture's decoded file width against its drawn device size. A picture under 0.9 times is
// soft and fails; over 1.5 times is reported as over-sized, not a failure. Pictures that are hidden (zero width) are not counted.
//
// Usage: node tools/playtest/lobby-symbols.cjs     (exit 0 when every visible symbol picture is 0.9 to 1.5 times its drawn size)
// Headless, about 30 seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const { execFileSync } = require('child_process');
// a die under 0.9 times is judged by the lane's PSNR (tools/assets/dice-copy-psnr.py, Lanczos at the drawn size), not by a browser's scaling
const dicePsnr = (file, drawn) => {
  const face = /die-(\d)-192\.webp$/.exec(file)?.[1];
  if (!face) return NaN;
  const out = execFileSync('python3', [path.join(ROOT, 'tools', 'assets', 'dice-copy-psnr.py'), '--face', face, '--size', String(drawn)], { cwd: ROOT, encoding: 'utf8' });
  return Number(/PSNR ([0-9.]+)/.exec(out)?.[1]);
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [
  ['390 by 844 at 3x, scrolled', 390, 844, 3, true],
  ['320 by 568 at 2x, scrolled', 320, 568, 2, true],
  ['768 by 1024 at 2x', 768, 1024, 2, false],
  ['1280 by 800 at 1x', 1280, 800, 1, false],
  ['1280 by 800 at 2x', 1280, 800, 2, false],
  ['1024 by 768 at 2x', 1024, 768, 2, false],
  ['568 by 320 landscape phone at 2x', 568, 320, 2, true],
];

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
  for (const [label, w, h, dpr, scroll] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    if (scroll) {
      for (let y = 0; y < 6; y++) { await page.evaluate(() => window.scrollBy(0, 700)); await page.waitForTimeout(400); }
      await page.waitForTimeout(1000);
    }
    const { rows, dice } = await page.evaluate(async () => {
      const dpr = window.devicePixelRatio || 1;
      const out = [];
      for (const img of document.querySelectorAll('img.sym3d')) {
        const r = img.getBoundingClientRect();
        if (r.width < 2) continue;
        const src = img.currentSrc || img.src;
        const probe = new Image(); probe.src = src; await probe.decode();
        out.push({ file: src.split('/').pop(), fileW: probe.naturalWidth, drawn: Math.round(r.width * dpr) });
      }
      const dice = [];
      for (const img of document.querySelectorAll('img.die')) {
        const r = img.getBoundingClientRect();
        if (r.width < 2) continue;
        const src = img.currentSrc || img.src;
        const probe = new Image(); probe.src = src; await probe.decode();
        const drawn = Math.round(r.width * dpr);
        dice.push({ file: src.split('/').pop(), fileW: probe.naturalWidth, drawn });
      }
      return { rows: out, dice };
    });
    await page.close();
    if (errors.length) { fails++; console.log(`${label}: page errors ${errors.join(' | ')}  FAIL`); }
    if (!rows.length) { fails++; console.log(`${label}: no visible symbol pictures  FAIL`); continue; }
    for (const r of rows) {
      readings++;
      const ratio = r.fileW / r.drawn;
      const soft = ratio < SOFT;
      if (soft) fails++;
      const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
      console.log(`${label}: ${r.file} at ${r.fileW} px for ${r.drawn} device px, ${ratio.toFixed(2)} times${note}  ${soft ? 'FAIL' : 'ok'}`);
    }
    for (const d of dice) {
      readings++;
      const ratio = d.fileW / d.drawn;
      const under = ratio < SOFT;
      if (under) d.psnr = dicePsnr(d.file, d.drawn);
      const ok = !under || d.psnr >= 39;
      if (!ok) fails++;
      const why = under ? `, under 0.9: PSNR ${d.psnr.toFixed(2)} dB at the drawn size (bar 39)` : '';
      console.log(`${label}: die ${d.file} at ${d.fileW} px for ${d.drawn} device px, ${ratio.toFixed(2)} times${why}  ${ok ? 'ok' : 'FAIL'}`);
    }
  }
  console.log(`\n${readings} symbol pictures, ${fails} failing. Soft below ${SOFT} times; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
