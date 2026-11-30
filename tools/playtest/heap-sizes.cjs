// The Gem Rush WIN coin heap at each size (art lane, round 181, item FI). The heap is a background picture of the WIN cell, drawn at 38 percent
// of the cell's width (large pile, `pile-l`), 30 percent (medium, `pile-m`) or 20 percent (small, `pile-s`), with the copy the browser picks
// by density (css/scene.css). For each pile at each screen this reads the copy the browser fetched and compares its width with the heap's
// drawn device size. A copy under 0.9 times its heap is soft and fails; over 1.5 times is reported (bytes only, as at 320 by 568 and 2x,
// where no smaller copy of the same pile exists).
//
// Usage: node tools/playtest/heap-sizes.cjs     (exit 0 when no heap is soft)
// Headless, about a minute (six page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [['320 by 568 at 2x', 320, 568, 2], ['390 by 844 at 3x', 390, 844, 3], ['1280 by 800 at 2x', 1280, 800, 2]];
const PILES = [['pile-l', 0.38], ['pile-m', 0.30], ['pile-s', 0.20]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const PILE_COPY = /coin-pile-(?:[ms]-)?(\d+)\.webp$/;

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
    const fetched = [];
    page.on('request', (r) => { const m = PILE_COPY.exec(r.url()); if (m) fetched.push(Number(m[1])); });
    await page.goto(`${base}#/slots`, { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .cabinet', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    for (const [pile, share] of PILES) {
      const before = fetched.length;
      await page.evaluate((pile) => { const cab = document.querySelector('.machine-gem-rush .cabinet'); cab.classList.remove('pile-l', 'pile-m', 'pile-s'); cab.classList.add(pile); }, pile);
      await page.waitForTimeout(1200);
      const cellPx = await page.evaluate(() => {
        const cell = document.querySelector('.machine-gem-rush .cabinet .hud-cell.win') || document.querySelector('.machine-gem-rush .hud-cell.win');
        return cell ? Math.round(cell.getBoundingClientRect().width * (window.devicePixelRatio || 1)) : 0;
      });
      const copy = fetched.slice(before).pop() ?? fetched.slice(0, before).pop();
      const name = `${label}, ${pile}`;
      if (!cellPx || copy === undefined) { fails++; console.log(`${name}: no WIN cell or no pile copy  FAIL`); continue; }
      readings++;
      const heap = share * cellPx;
      const ratio = copy / heap;
      const soft = ratio < SOFT;
      if (soft) fails++;
      const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
      console.log(`${name}: copy ${copy} px for a heap of ${heap.toFixed(0)} device px (${Math.round(share * 100)}% of the ${cellPx} px cell), ${ratio.toFixed(2)} times${note}  ${soft ? 'FAIL' : 'ok'}`);
    }
    await page.close();
  }
  console.log(`\n${readings} heaps read, ${fails} failing. Soft below ${SOFT} times; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
