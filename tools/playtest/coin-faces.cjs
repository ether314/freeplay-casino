// The Hold and Win coin faces (art lane, round one hundred and seventy-nine, item DX). A forced Vault Rush board (six coins, the
// bonus is triggered by queued random values, as the other Hold and Win probes do) is played at four sizes. For each, the coin face the
// browser fetched (`hw-coin-face-<px>.webp`) is compared with the coin's drawn device size (its CSS width times the density). A copy under
// 0.9 times its coin is soft and fails. A copy over 1.5 times is over-sized: reported, not a failure (bytes, not sharpness).
//
// Usage: node tools/playtest/coin-faces.cjs            (exit 0 when no coin is soft)
//        node tools/playtest/coin-faces.cjs --control  (the soft bar becomes 2.0 times, so every coin fails: exit 1 is the pass)
// Headless, about a minute (four page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.argv.includes('--control');
const SOFT = CONTROL ? 2.0 : 0.9;
const OVER = 1.5;
const SIZES = [[320, 568, 2], [375, 667, 2], [390, 844, 2], [360, 740, 3], [390, 844, 3], [768, 1024, 2], [1280, 800, 1], [1280, 800, 2], [1024, 768, 1], [844, 390, 2], [844, 390, 3], [568, 320, 1], [568, 320, 2], [844, 390, 1], [481, 320, 2], [520, 320, 2], [600, 320, 2], [481, 320, 1], [520, 320, 1], [600, 320, 1], [320, 568, 3]];  // the short 1x window (round 197, item GQ); the short 2x and the sideways 1x (round 198, item GV)  // the sideways phone at 2x and 3x were added in round 196 (item GM) // 1024 by 768 at 1x added in round 188 (item KM)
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
  let fails = 0;
  for (const [w, h, dpr] of SIZES) {
    const label = `coin at ${w} by ${h}, ${dpr}x`;
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const fetched = new Set();
    page.on('request', (r) => { const m = /hw-coin-face(?:-(\d+))?\.webp$/.exec(r.url()); if (m) fetched.add(m[1] ? Number(m[1]) : 384); });  // the master is the 384 px face (no suffix; round 196, item GM)
    await page.goto(`${base}#/vaultrush`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const found = await page.evaluate(async () => {
      const m = await import('/js/games/holdwin-math.js');
      for (let t = 0; t < 2000000; t++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        if (m.coinCells(m.gridAt(stops)).length >= m.TRIGGER) return stops;
      }
      return null;
    });
    if (!found) { fails++; console.log(`${label}: no forced board found  FAIL`); await page.close(); continue; }
    await page.evaluate((stops) => {
      const queue = [...stops];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
    }, found);
    await page.locator('button.btn-spin').first().click();
    await page.waitForFunction(() => { const x = document.querySelector('.hw-wrap'); return !!x && x.getBoundingClientRect().width > 0; }, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const drawn = await page.evaluate(() => {
      const coin = document.querySelector('.hw-cell:not([class*="jp-"]) .hw-coin');
      if (!coin) return null;
      return Math.round(coin.getBoundingClientRect().width * (window.devicePixelRatio || 1));
    });
    await page.close();
    if (!drawn || !fetched.size) { fails++; console.log(`${label}: no coin or no face fetched  FAIL`); continue; }
    const copy = Math.max(...fetched);
    const ratio = copy / drawn;
    const bad = [];
    if (ratio < SOFT) bad.push(`soft at ${ratio.toFixed(2)} times`);
    if (!bad.length) {
      const note = ratio > OVER ? ' (over-sized, bytes only)' : '';
      console.log(`${label}: coin ${drawn} device px, face ${copy} px, ${ratio.toFixed(2)} times${note}  ok`);
    } else {
      fails++;
      console.log(`${label}: coin ${drawn} device px, face ${copy} px, ${ratio.toFixed(2)} times  FAIL: ${bad.join('; ')}`);
    }
  }
  console.log(`\n${SIZES.length} sizes, ${fails} failing. Soft below ${SOFT} times, over-sized above ${OVER} times${CONTROL ? ' (control)' : ''}.`);
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
});
