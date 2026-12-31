// Tightrope fallen walker (about a minute): the plain CSS marker (shown until the stage pictures load, or if one is missing) that falls off either
// end must stay whole inside the stage; the rendered one is checked by tightrope-art.cjs. With the pictures blocked, in Tightrope and Tightrope Boost, at 320 and 390 px, with reduced
// motion, this deals until the marker has fallen off the left end and then off the right end, and checks that the coin and the pole, measured with
// their rotation, lie inside .trp-stage (no part of them is clipped by its overflow: hidden).
// Usage: node tools/playtest/tightrope-fall.cjs     (from anywhere; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT)) { res.writeHead(404); res.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
// how far a box pokes out of the stage on each side, in CSS px (0 when it lies inside)
const overflowOf = (box, stage) => Math.max(0, stage.left - box.left, box.right - stage.right, stage.top - box.top, box.bottom - stage.bottom);
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  const seen = {};
  try {
    for (const [route, width] of [['tightrope', 320], ['tightrope', 390], ['tightropeboost', 320], ['tightropeboost', 390]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.route('**/assets/tightrope/**', (r) => r.abort());
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForSelector('.trp-board');
      await page.waitForTimeout(400);
      for (let i = 0; i < 40 && !(seen[`${route}-${width}-left`] && seen[`${route}-${width}-right`]); i++) {
        await page.evaluate(() => document.querySelector('.trp-board').classList.remove('done'));
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.trp-board.done') && document.querySelector('.trp-board').dataset.fell !== undefined && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 12000 });
        const r = await page.evaluate(() => {
          const b = document.querySelector('.trp-board');
          if (!b.dataset.side) return null;
          const box = (sel) => { const e = document.querySelector(sel); const q = e.getBoundingClientRect(); return { left: q.left, right: q.right, top: q.top, bottom: q.bottom }; };
          return { side: b.dataset.side, stage: box('.trp-stage'), coin: box('.trp-coin'), pole: box('.trp-pole'), walkerFell: document.querySelector('.trp-walker').classList.contains('fell') };
        });
        if (!r || !r.walkerFell) continue;
        const key = `${route}-${width}-${r.side}`;
        if (seen[key]) continue;
        seen[key] = true;
        const coin = overflowOf(r.coin, r.stage), pole = overflowOf(r.pole, r.stage);
        console.log(`${route} ${width} px, fell off the ${r.side}: coin pokes out by ${coin.toFixed(1)} px, pole by ${pole.toFixed(1)} px`);
        if (coin > 0.5 || pole > 0.5) failures.push(`${route} ${width} px, fell off the ${r.side}: the coin pokes out of the stage by ${coin.toFixed(1)} px and the pole by ${pole.toFixed(1)} px`);
      }
      for (const side of ['left', 'right']) if (!seen[`${route}-${width}-${side}`]) failures.push(`${route} ${width} px: no fall off the ${side} end in 40 deals`);
      await ctx.close();
    }
  } catch (e) {
    failures.push('error: ' + e.message);
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log('FAIL: ' + failures.join('; ')); process.exit(1); }
  console.log('ok: the fallen marker lies inside the stage at both ends, in Tightrope and Tightrope Boost, at 320 and 390 px');
  process.exit(0);
});
