// Gem Rush on a short desktop screen (art lane, round one hundred item T100-A; the REVIEW.md item "Gem Rush at 1280 x 800 after a win"):
// the SPIN and its TOTAL BET row must be in view without a scroll, and the reels must clear the sticky top bar. It reads the flat, 3D and
// Boost machines at five desktop sizes (1280 by 720 added in round one hundred and twenty-four, for the 0.65 band). Exit 0 when each route fits each size.
//
// Usage: node tools/playtest/gem-rush-short-desktop.cjs   (from the repo root; needs Playwright with Chromium; about a minute)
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

const SIZES = [[1280, 720], [1280, 800], [1366, 768], [1280, 900], [1440, 900]];
const ROUTES = ['slots', 'gem3d', 'slotsboost'];

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0;
  try {
    for (const [w, h] of SIZES) {
      for (const route of ROUTES) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        await page.goto(base + '#/' + route, { waitUntil: 'load' });
        await page.waitForSelector('.stage.machine-gem-rush .btn-spin', { timeout: 30000 });
        await page.waitForTimeout(1500);
        await page.evaluate(() => window.scrollTo(0, 0));
        const r = await page.evaluate(() => {
          const top = document.querySelector('.topbar');
          const topBottom = top ? top.getBoundingClientRect().bottom : 0;
          const reels = document.querySelector('.stage.machine-gem-rush .reels') || document.querySelector('.stage.machine-gem-rush');
          const spin = document.querySelector('.stage.machine-gem-rush .btn-spin').getBoundingClientRect();
          return { spinBottom: Math.round(spin.bottom), reelsTop: Math.round(reels.getBoundingClientRect().top), topBottom: Math.round(topBottom) };
        });
        const fits = r.spinBottom <= h && r.reelsTop >= r.topBottom;
        if (!fits) bad++;
        console.log(`${fits ? 'ok  ' : 'FAIL'} ${w}x${h} ${route}: SPIN bottom ${r.spinBottom} px (viewport ${h}), reels top ${r.reelsTop} px (top bar ${r.topBottom})`);
        await ctx.close();
      }
    }
  } catch (e) {
    bad++;
    console.log(`FAIL the check ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (bad) { console.log(`\n${bad} case(s) do not fit the screen.`); process.exit(1); }
  console.log('\nGem Rush fits the short desktop screens.');
});
