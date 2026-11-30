// The 3D drums' paytable pictures (art lane, round one hundred and seventy-nine, item DU). For each drum route (Vault Rush 3D and Gem Rush
// 3D HD) at a phone (390 by 844, 3x), a desktop (1280 by 800, 2x), a small phone (320 by 568, 2x) and a 1x desktop (1280 by 800, 1x; round 188, item KK), this opens the Paytable after the drum has mounted, then reads each
// `img.pt-sprite`: its drawn device size against the decoded width of the file the browser chose. A picture under 0.9 times its drawn size
// is soft and fails. A picture over 1.5 times is over-sized: reported, not a failure. Any fetch of the 384 px file during the Paytable fails
// (that is the regression DU fixed: the drum loads the 192 and 288 px copies, and a paytable that fetched the 384 px set added about 470 KiB).
// The Paytable's own symbol bytes are reported and must stay within one copy set (BUDGET_KIB).
//
// Usage: node tools/playtest/paytable-sprites.cjs            (exit 0 when every picture passes)
//        node tools/playtest/paytable-sprites.cjs --control  (the soft bar becomes 2.0 times, so every picture fails: exit 1 is the pass)
// Headless, about two minutes (four page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.argv.includes('--control');
const SOFT = CONTROL ? 2.0 : 0.9;
const OVER = 1.5; // reported only: over-size is bytes or decode work, not sharpness (as reel-bands.cjs reports it)
const BUDGET_KIB = 200; // one copy set: the 192 px set is about 177 KiB; the 384 px set is about 470 KiB
const ROUTES = ['vaultrush', 'gemhd'];
const VIEWPORTS = [[390, 844, 3], [1280, 800, 2], [320, 568, 2], [1280, 800, 1], [844, 390, 3], [568, 320, 1], [568, 320, 2]];  // the short windows were added in round 198 (item GW) // the sideways 3x was added in round 197 (item GP) // the 1x desktop was added in round 188 (item KK)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const SYMBOL_FILE = /symbols-3d\/webp\/([a-z]+)(?:-(\d+))?\.webp$/;

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let fails = 0, pages = 0;
  for (const route of ROUTES) {
    for (const [w, h, dpr] of VIEWPORTS) {
      pages++;
      const label = `${route} paytable at ${w} by ${h}, ${dpr}x`;
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      let phase = 'mount';
      const paytableFiles = [];
      page.on('request', (r) => {
        if (SYMBOL_FILE.test(r.url()) && phase === 'paytable') paytableFiles.push(decodeURIComponent(r.url().split('/').pop()));
      });
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForSelector('.scene3d canvas', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      phase = 'paytable';
      await page.locator('button, a', { hasText: /^Paytable$/ }).first().click().catch(() => {});
      // wait until the pictures have a width and have loaded, not for a fixed time: the dialog animates in, and a picture reads zero
      // width until it is drawn (at 320 by 568 the check read none)
      await page.waitForFunction(() => [...document.querySelectorAll('.paytable img.pt-sprite')].some((i) => i.getBoundingClientRect().width >= 4 && i.complete), null, { timeout: 8000 }).catch(() => {});
      let pics = await page.evaluate(async () => {
        const dpr = window.devicePixelRatio;
        const out = [];
        for (const img of document.querySelectorAll('.paytable img.pt-sprite')) {
          const r = img.getBoundingClientRect();
          if (r.width < 4) continue;
          const src = img.currentSrc || img.src;
          const probe = new Image(); probe.src = src; await probe.decode();
          out.push({ file: src.split('/').pop(), fileW: probe.naturalWidth, drawn: Math.round(r.width * dpr) });
        }
        // the Vault Rush Paytable hides its icon column at 360 px and narrower (css/app.css), so no picture is drawn there, by design
        const iconColumnHidden = (() => { const td = document.querySelector('.paytable td:first-child'); return td ? getComputedStyle(td).display === 'none' : false; })();
        return { out, iconColumnHidden };
      });
      await page.close();
      if (!pics.out.length && pics.iconColumnHidden) { console.log(`${label}: the icon column is hidden at this width (by design, css/app.css, 360 px and narrower), nothing to check  ok`); continue; }
      if (!pics.out.length) { fails++; console.log(`${label}: no sprite pictures in the Paytable  FAIL`); continue; }
      pics = pics.out;
      const bad = [];
      const over = [];
      let worst = { ratio: Infinity, file: '' };
      for (const p of pics) {
        const ratio = p.fileW / p.drawn;
        if (ratio < SOFT) bad.push(`${p.file} soft at ${ratio.toFixed(2)} times`);
        if (ratio > OVER) over.push(p.file);
        if (ratio < worst.ratio) worst = { ratio, file: p.file };
      }
      const big = paytableFiles.filter((f) => !/-\d+\.webp$/.test(f));
      const fetchedKiB = paytableFiles.reduce((s, f) => {
        const p = path.join(ROOT, 'assets/symbols-3d/webp', f);
        return s + (fs.existsSync(p) ? fs.statSync(p).size : 0);
      }, 0) / 1024;
      const verdict = [];
      if (big.length) verdict.push(`fetched the 384 px set (${big.join(', ')}): the regression`);
      if (fetchedKiB > BUDGET_KIB) verdict.push(`${fetchedKiB.toFixed(0)} KiB fetched, over the ${BUDGET_KIB} KiB budget`);
      if (errors.length) verdict.push(`page errors: ${errors.join(' | ')}`);
      if (bad.length) verdict.push(bad.join('; '));
      const ok = verdict.length === 0;
      if (!ok) fails++;
      console.log(`${label}: ${pics.length} pictures at ${[...new Set(pics.map((p) => p.drawn))].join('/')} device px, ` +
        `${[...new Set(pics.map((p) => p.file))].join(', ')} at ${worst.ratio.toFixed(2)} to ${Math.max(...pics.map((p) => p.fileW / p.drawn)).toFixed(2)} times` +
        `${over.length ? ` (${over.length} over ${OVER}, bytes only)` : ''}; ` +
        `paytable fetched ${paytableFiles.length ? paytableFiles.length + ' files, ' + fetchedKiB.toFixed(0) + ' KiB' : 'nothing'}  ${ok ? 'ok' : 'FAIL: ' + verdict.join(' | ')}`);
    }
  }
  console.log(`\n${pages} Paytables, ${fails} failing. Soft below ${SOFT} times, over-sized above ${OVER} times, budget ${BUDGET_KIB} KiB${CONTROL ? ' (control)' : ''}.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
