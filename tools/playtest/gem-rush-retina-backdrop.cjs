// Gem Rush's desktop backdrop at two densities (art lane, round-ninety-three item T93-A). Screens at 2 device pixels per pixel get the
// 2560 x 1600 picture (stage-gem-2x.webp); 1x desktop screens keep stage-gem.webp; phones keep the portrait picture. It reads the stage's
// computed background at 1280 px with a device pixel ratio of 1 and 2, and at 390 px with 2. Exit 0 when each matches.
//
// Usage: node tools/playtest/gem-rush-retina-backdrop.cjs   (from the repo root; needs Playwright with Chromium; well under a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const CASES = [
  { name: 'desktop 1280 px at 1x', width: 1280, height: 800, dpr: 1, want: 'stage-gem.webp' },
  { name: 'desktop 1280 px at 2x', width: 1280, height: 800, dpr: 2, want: 'stage-gem-2x.webp' },
  { name: 'phone 390 px at 2x', width: 390, height: 844, dpr: 2, want: 'stage-gem-portrait.webp' },
];

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0;
  try {
    for (const c of CASES) {
      const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: c.dpr });
      const page = await ctx.newPage();
      await page.goto(base + '#/slotsboost', { waitUntil: 'load' });
      await page.waitForSelector('.stage.machine-gem-rush .btn-spin', { timeout: 20000 });
      await page.waitForTimeout(600);
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.stage.machine-gem-rush'), '::before').backgroundImage);
      const ok = bg.includes(c.want);
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name}: ${bg.slice(-40)}`);
      await ctx.close();
    }
  } catch (e) {
    bad++;
    console.log(`FAIL the check ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (bad) { console.log(`\n${bad} case(s) show the wrong backdrop.`); process.exit(1); }
  console.log('\nGem Rush backdrop: each density gets its picture.');
});
