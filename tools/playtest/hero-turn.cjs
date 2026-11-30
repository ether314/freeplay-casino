// The lobby hero canvas after a turn (art lane, round one hundred and seventy-nine, item DY). The lobby is opened at 390 by 844 at 3x, the
// hero canvas's backing is read against its drawn device size (its CSS width times the density), then the phone is turned to 844 by 390 and
// back to 390 by 844, and read again after each turn. A backing under 0.9 times its drawn size is soft, and over 1.5 times is over-sized:
// both fail. A page error fails. The `.ambient` background is not the hero and is skipped.
//
// Usage: node tools/playtest/hero-turn.cjs     (exit 0 when all three readings pass)
// Headless, about 20 seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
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
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const read = (label) => page.evaluate((label) => {
    const c = [...document.querySelectorAll('canvas')].find((x) => !x.classList.contains('ambient'));
    if (!c) return { label, found: false };
    const r = c.getBoundingClientRect();
    const drawn = Math.round(r.width * (window.devicePixelRatio || 1));
    return { label, found: true, backing: `${c.width} by ${c.height}`, drawn, ratio: c.width / drawn };
  }, label);
  const steps = [];
  steps.push(await read('390 by 844 at 3x (mount)'));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(2500);
  steps.push(await read('844 by 390 at 3x (turned)'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(2500);
  steps.push(await read('390 by 844 at 3x (turned back)'));
  await browser.close();
  server.close();

  let fails = 0;
  for (const s of steps) {
    if (!s.found) { fails++; console.log(`${s.label}: no hero canvas  FAIL`); continue; }
    const ok = s.ratio >= 0.9 && s.ratio <= 1.5;
    if (!ok) fails++;
    console.log(`${s.label}: backing ${s.backing} for ${s.drawn} device px, ${s.ratio.toFixed(2)} times  ${ok ? 'ok' : 'FAIL'}`);
  }
  if (errors.length) { fails++; console.log(`page errors: ${errors.join(' | ')}  FAIL`); }
  console.log(`\n${steps.length} readings, ${fails} failing.`);
  process.exit(fails ? 1 : 0);
});
