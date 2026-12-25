// Screenshots the MEGA WIN card on Gem Rush at 390 by 844, 2x (art lane, round twenty-one item 3, 2026-12-03). A round that returns
// thirty times the stake goes through the store (placeBet, payout, finishRound), as a real round does, and the page is captured once the
// card has settled. Read the heap, the ribbon and the amount by eye: this writes the pictures and checks nothing else.
// Usage: node tools/playtest/bigwin-shot.cjs <out-dir> [width] [height] [density] [route]
//   defaults: 390 844 2 slots (about 15 seconds). Arguments in that order; each one is optional, but a later one needs the earlier ones.
//   WAIT_MS=<ms> sets the wait before the capture (default 1200; the banner closes at about 3.8 s).
//   The file is mega-<width>[-<route>].png in <out-dir>; the run prints whether the banner was in the DOM at capture.
//   Serves the repo on a free port for the run only. It writes pictures and checks nothing else: see bigwin-rule.cjs for the rule check.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
if (!process.argv[2]) { console.log('usage: node tools/playtest/bigwin-shot.cjs <out-dir> [width] [height] [density] [route]   (see the header)'); process.exit(1); }
const OUT = path.resolve(process.argv[2]);
const VW = Number(process.argv[3] || 390), VH = Number(process.argv[4] || 844), DPR = Number(process.argv[5] || 2), ROUTE = process.argv[6] || 'slots';   // a width, height and density may be given (round forty-two item 4)   // a width and height may be given (round thirty-three item 5)
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  try {
    fs.mkdirSync(OUT, { recursive: true });
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR });
    const page = await context.newPage();
    await page.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate(async () => {
      const S = await import('/js/store.js');
      S.placeBet(500);
      S.payout(500 * 30);
      S.finishRound();
    });
    await page.waitForTimeout(Number(process.env.WAIT_MS || 1200));
    const banner = await page.evaluate(() => !!document.querySelector('.bw'));
    console.log(`banner in DOM at capture: ${banner}`);
    const file = path.join(OUT, `mega-${VW}${ROUTE === 'slots' ? '' : '-' + ROUTE}.png`);
    await page.screenshot({ path: file });
    console.log(`wrote ${file}`);
    await context.close();
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
