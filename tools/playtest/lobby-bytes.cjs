// The lobby's picture bytes on a fresh load (art lane, round 188, item KJ). At 390 by 844 at 3x and 1280 by 800 at 1x this loads the lobby
// and records every response by kind: the app's JavaScript, the three.js bundle, the GLB model, the pictures (webp, png, jpg, svg), CSS and
// fonts, and the rest. It reports the first 2.5 seconds after load, and then after the page is scrolled to its end (the tiles below the fold).
// Each decoded picture is read at its file's own pixel width (`naturalWidth` is density-corrected for srcset candidates, so it is not used),
// against its drawn device width: a copy over 1.5 times is over-sized (bytes only, listed with its bytes), and a copy under 0.9 times is
// soft (judge it by PSNR at its drawn size, as the art lane does). Vector (svg) pictures have no copy size and are counted as vector.
// It is a measurement: it prints the figures and exits 0.
//
// Usage: node tools/playtest/lobby-bytes.cjs     (headless, about a minute: two loads)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SCREENS = [['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 1x', 1280, 800, 1]];
const OVER = 1.5;
const SOFT = 0.9;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const KIND = (rel) => {
  const ext = path.extname(rel).toLowerCase();
  if (['.webp', '.png', '.jpg', '.svg'].includes(ext)) return 'pictures';
  if (ext === '.glb') return 'GLB model';
  if (rel.startsWith('assets/vendor/three/')) return 'three.js';
  if (ext === '.js' || ext === '.mjs') return 'app JS';
  if (ext === '.css') return 'CSS';
  if (ext === '.woff2') return 'fonts';
  return 'other';
};

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// each file counted once: a picture drawn twice is requested twice, and its bytes are the file's, not the requests'
const tally = (rows) => {
  const files = new Map(rows.map((r) => [r.rel, r]));
  const t = {};
  for (const r of files.values()) { t[r.kind] = t[r.kind] || { n: 0, bytes: 0 }; t[r.kind].n++; t[r.kind].bytes += r.bytes; }
  return t;
};
const fmt = (t) => ['app JS', 'three.js', 'GLB model', 'pictures', 'CSS', 'fonts', 'other']
  .filter((k) => t[k]).map((k) => `${k} ${t[k].n} files ${(t[k].bytes / 1024).toFixed(1)} KiB`).join(', ') || 'none';

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [label, w, h, dpr] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const rows = [];
    const pending = [];
    page.on('response', (r) => {
      const url = r.url();
      if (!url.startsWith(base)) return;
      const rel = decodeURIComponent(new URL(url).pathname).replace(/^\//, '');
      pending.push(r.body().then((b) => rows.push({ rel, kind: KIND(rel), bytes: b.length })).catch(() => {}));
    });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await Promise.all(pending.splice(0));
    const firstRows = rows.slice();
    // the tiles below the fold: scroll to the end, let the pictures arrive
    for (let y = 0; y < 16; y++) { await page.evaluate(() => window.scrollBy(0, 600)); await page.waitForTimeout(250); }
    await page.waitForTimeout(1200);
    await Promise.all(pending.splice(0));
    const allRows = rows.slice();
    const pics = await page.evaluate(async () => {
      const dpr = window.devicePixelRatio || 1;
      const out = [];
      for (const img of document.images) {
        if (!img.complete || !img.naturalWidth) continue;
        const r = img.getBoundingClientRect();
        if (r.width < 4) continue;
        const cur = img.currentSrc || img.src;
        const rel = decodeURIComponent(new URL(cur).pathname).replace(/^\//, '');
        const i = new Image();
        i.src = cur;
        await i.decode().catch(() => {});
        out.push({ rel, pixels: i.naturalWidth, drawn: r.width * dpr });
      }
      return out;
    });
    await page.close();

    console.log(`${label}, first 2.5 s after load: ${fmt(tally(firstRows))}`);
    console.log(`${label}, after a full scroll: ${fmt(tally(allRows))}`);
    const seen = new Map();
    for (const p of pics) {
      const key = p.rel + '@' + Math.round(p.drawn);
      if (seen.has(key)) continue;
      seen.set(key, p);
    }
    let vectors = 0, listed = 0;
    for (const p of seen.values()) {
      if (p.rel.endsWith('.svg')) { vectors++; continue; }
      const ratio = p.pixels / p.drawn;
      if (ratio >= SOFT && ratio <= OVER) continue;
      const row = allRows.find((r) => r.rel === p.rel);
      const tag = ratio > OVER ? 'over-sized, bytes only' : 'soft: judge by PSNR';
      listed++;
      console.log(`  ${p.rel} at ${p.pixels} px for ${p.drawn.toFixed(0)} device px, ${ratio.toFixed(2)} times (${tag}), ${row ? row.bytes + ' bytes' : 'bytes not read'}`);
    }
    console.log(`  ${seen.size - vectors} copies drawn (${listed} listed above), ${vectors} vector pictures (no copy size).`);
  }
  await browser.close();
  server.close();
  process.exit(0);
});
