// The 3D drum textures against the reel they are drawn on (art lane, round one hundred and seventy-eight, item DQ). For each drum route (Vault
// Rush 3D and Gem Rush 3D HD, both mounted by js/games/gem3d.js) at each viewport, this reads the symbol file the page actually fetched:
// `<name>-192.webp` and `<name>-288.webp` for a copy, or the 384 px file (no suffix). The texture is that size. It is compared with the
// reel's device width (the stage's device width over the five reels). A texture under 0.9 times its reel is soft and fails the check,
// unless it is a KNOWN_LIMITS entry, with its reason. A texture over 1.5 times is over-sized (bytes and memory, not sharpness): reported,
// not a failure. A drum that never fetches a symbol file fails, because a silent drum proves nothing.
//
// Usage: node tools/playtest/drum-textures.cjs            (exit 0 when no drum is soft outside KNOWN_LIMITS)
//        node tools/playtest/drum-textures.cjs --control  (sets the bar to 1.5 times, so every drum is soft: exit 1 is the pass)
// Headless, a few minutes (12 page loads, one at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.argv.includes('--control');
const BAR = CONTROL ? 1.5 : 0.9;
const OVER = 1.5;
const ROUTES = ['vaultrush', 'gemhd'];
const VIEWPORTS = [
  [390, 844, 3], [844, 390, 3], [320, 568, 2], [768, 1024, 2], [1280, 800, 2], [1920, 1080, 2],
];
// A soft drum that is known and accepted. Each names its reason; a new soft drum fails the check.
const KNOWN_LIMITS = {
  'vaultrush@844x390@3x': 'the landscape phone: the reel is 444 device px and its 384 px texture is 0.86 times it. The 384 px PNG renders are the largest source (assets/symbols-3d/*.png), and a 480 px re-render for one orientation was rejected (about 700 KB of copies). Art lane, round one hundred and seventy-seven, item DM.',
};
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
  let soft = 0, known = 0, missing = 0, over = 0, drums = 0;
  for (const route of ROUTES) {
    for (const [w, h, dpr] of VIEWPORTS) {
      const label = `${route} at ${w} by ${h}, ${dpr}x`;
      const key = `${route}@${w}x${h}@${dpr}x`;
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const sizes = [];
      page.on('request', (r) => {
        const m = /symbols-3d\/webp\/[a-z]+(?:-(\d+))?\.webp$/.exec(r.url());
        if (m) sizes.push(m[1] ? Number(m[1]) : 384);
      });
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForSelector('.scene3d canvas', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const stage = await page.evaluate(() => {
        const el = document.querySelector('.scene3d');
        if (!el) return null;
        return { css: el.getBoundingClientRect().width, dpr: window.devicePixelRatio || 1 };
      });
      await page.close();
      drums++;
      if (!stage || !sizes.length) {
        missing++;
        console.log(`${label}: the drum did not mount or fetch a symbol file  FAIL`);
        continue;
      }
      const texture = sizes[0];
      const reel = (stage.css * stage.dpr) / 5;
      const ratio = texture / reel;
      const mixed = sizes.some((s) => s !== texture) ? '  (mixed sizes fetched)' : '';
      let verdict = '';
      if (ratio < BAR) {
        if (!CONTROL && KNOWN_LIMITS[key]) { known++; verdict = '  KNOWN LIMIT'; }
        else { soft++; verdict = '  SOFT, FAIL'; }
      } else if (ratio > OVER) { over++; verdict = '  over-sized (bytes, not sharpness)'; }
      console.log(`${label}: stage ${Math.round(stage.css)} CSS px, reel ${Math.round(reel)} device px, texture ${texture} px (${ratio.toFixed(2)} times)${verdict}${mixed}`);
    }
  }
  console.log(`\n${drums} drums: ${soft} soft (fail), ${known} known limit, ${missing} did not mount, ${over} over-sized. Bar ${BAR} times${CONTROL ? ' (control)' : ''}.`);
  if (KNOWN_LIMITS && Object.keys(KNOWN_LIMITS).length) console.log(`known limits: ${Object.keys(KNOWN_LIMITS).join(', ')}`);
  await browser.close();
  server.close();
  process.exit(soft || missing ? 1 : 0);
});
