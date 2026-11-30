// The play dice's faces on the Chuck-a-Luck boxes (art lane, round 184, item HK; round 185, item IJ). js/dice-faces.js swaps each rolled `.ck-die` box for its face picture: the 256 px
// copy (face-N-256.webp) on a phone at 2x, the 384 px file otherwise. The check injects two boxes with glyphs on the dice route (as a roll
// sets them), lets the page swap them, and reads each face's file and its drawn device size. A face under 0.9 times is soft and fails; over
// 1.5 times is reported (bytes only). Before HK the 2x phone drew the 384 px face at 1.75 times.
//
// Usage: node tools/playtest/play-dice.cjs     (exit 0 when no face is soft)
// Headless, about 30 seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [['320 by 568 at 2x', 320, 568, 2], ['390 by 844 at 3x', 390, 844, 3], ['768 by 1024 at 2x', 768, 1024, 2], ['1280 by 800 at 2x', 1280, 800, 2], ['1280 by 800 at 1x', 1280, 800, 1]];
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
    await page.goto(`${base}#/chuckaluck`, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    // the first two of the game's own dice boxes get the glyphs a roll sets (faces 2 and 5); the watcher in js/dice-faces.js swaps them
    await page.evaluate(() => { const boxes = [...document.querySelectorAll('.ck-dice .ck-die')].slice(0, 2); [2, 5].forEach((f, i) => { if (boxes[i]) boxes[i].textContent = String.fromCodePoint(0x2680 + f - 1); }); });
    await page.waitForTimeout(1200);
    const faces = await page.evaluate(async () => {
      const dpr = window.devicePixelRatio || 1;
      const out = [];
      for (const img of document.querySelectorAll('img[src*="face-"]')) {
        const r = img.getBoundingClientRect();
        if (r.width < 2) continue;
        const src = img.currentSrc || img.src;
        const probe = new Image(); probe.src = src; await probe.decode();
        out.push({ file: src.split('/').pop(), fileW: probe.naturalWidth, drawn: Math.round(r.width * dpr) });
      }
      return out;
    });
    await page.close();
    if (errors.length) { fails++; console.log(`${label}: page errors ${errors.join(' | ')}  FAIL`); }
    if (!faces.length) { fails++; console.log(`${label}: no face pictures drawn  FAIL`); continue; }
    for (const f of faces) {
      readings++;
      const ratio = f.fileW / f.drawn;
      const soft = ratio < SOFT;
      if (soft) fails++;
      const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
      console.log(`${label}: ${f.file} at ${f.fileW} px for ${f.drawn} device px, ${ratio.toFixed(2)} times${note}  ${soft ? 'FAIL' : 'ok'}`);
    }
  }
  console.log(`\n${readings} face pictures read, ${fails} failing. Soft below ${SOFT} times; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
