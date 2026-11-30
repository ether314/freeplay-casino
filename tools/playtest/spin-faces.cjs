// The SPIN button's face on the Gem Rush and Gem Rush Boost machines (art lane, round 181, item FJ). At each screen the button's face is the
// file its computed background names, read and decoded, against the button's drawn device width (its CSS width times the density). A face
// under 0.9 times its button is soft and fails; over 1.5 times is reported as over-sized (bytes only). Before FJ the 320 by 568 phone at 2x drew
// the 256 px base face at 0.54 times (css/scene.css, the 2x phone rule now gives the 560 px copy: 1.19 times).
//
// Usage: node tools/playtest/spin-faces.cjs     (exit 0 when every face is 0.9 to 1.5 times its button, or over and reported)
// Headless, about a minute (eight page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const SOFT = 0.9;
const OVER = 1.5;
const SCREENS = [['844 by 390 at 2x', 844, 390, 2], ['568 by 320 at 2x', 568, 320, 2], ['320 by 568 at 2x', 320, 568, 2], ['768 by 1024 at 2x', 768, 1024, 2], ['1024 by 768 at 2x', 1024, 768, 2], ['1280 by 800 at 2x', 1280, 800, 2], ['390 by 844 at 3x', 390, 844, 3], ['844 by 390 landscape at 3x', 844, 390, 3], ['1280 by 800 at 1x', 1280, 800, 1], ['768 by 1024 at 1x', 768, 1024, 1]];
const ROUTES = ['slots', 'slotsboost'];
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
    for (const route of ROUTES) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const row = await page.evaluate(async () => {
        const btn = document.querySelector('.machine-gem-rush .btn-spin');
        if (!btn) return null;
        const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(btn).backgroundImage);
        if (!m) return null;
        const probe = new Image(); probe.src = m[1]; await probe.decode();
        return { file: m[1].split('/').pop(), fileW: probe.naturalWidth, drawn: Math.round(btn.getBoundingClientRect().width * (window.devicePixelRatio || 1)) };
      });
      await page.close();
      const name = `${label}, ${route}`;
      if (errors.length) { fails++; console.log(`${name}: page errors ${errors.join(' | ')}  FAIL`); }
      if (!row) { fails++; console.log(`${name}: no SPIN face  FAIL`); continue; }
      readings++;
      const ratio = row.fileW / row.drawn;
      const soft = ratio < SOFT;
      if (soft) fails++;
      const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
      console.log(`${name}: ${row.file} at ${row.fileW} px for ${row.drawn} device px, ${ratio.toFixed(2)} times${note}  ${soft ? 'FAIL' : 'ok'}`);
    }
  }
  console.log(`\n${readings} SPIN faces read, ${fails} failing. Soft below ${SOFT} times; over-sized above ${OVER} times is reported only.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
