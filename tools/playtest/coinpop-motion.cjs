// The Hold & Win base coin's pop under reduced motion (art lane, round one hundred and twenty-two, item V122-A).
// A `.hw-cell.pop` coin runs `coinpop` for 0.5 s with motion allowed. With prefers-reduced-motion: reduce, the global rule in css/app.css
// (the one that sets every animation to 0.01 ms, one time) must end it at once. Reading `animationName` does not show this: the name stays
// set under the rule, so a check on the name passes either way. This reads the duration, which is what the eye sees.
//
// Usage: node tools/playtest/coinpop-motion.cjs     (from the repo root; exits 1 on a failure)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  fs.readFile(f, (err, data) => { if (err) { res.statusCode = 404; return res.end(); } res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(data); });
});

// the duration in seconds of the pop on a coin in a Hold & Win cell (the same markup the board draws)
const popDuration = (page) => page.evaluate(async () => {
  const { fmt } = await import('/js/ui.js');
  const cell = document.createElement('div'); cell.className = 'hw-cell pop';
  const coin = document.createElement('div'); coin.className = 'hw-coin';
  const amt = document.createElement('span'); amt.className = 'amt'; amt.textContent = fmt(500); coin.append(amt); cell.append(coin);
  const wrap = document.createElement('div'); wrap.className = 'hw-wrap'; wrap.style.cssText = 'position:fixed;left:16px;top:20px;width:300px;z-index:99;';
  const board = document.createElement('div'); board.className = 'hw-board'; board.append(cell); wrap.append(board); document.body.append(wrap);
  await new Promise((res) => requestAnimationFrame(res));
  const d = parseFloat(getComputedStyle(coin).animationDuration);
  wrap.remove();
  return d;
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = 0;
  for (const [mode, ok, want] of [['no-preference', (d) => d >= 0.4, '0.5 s'], ['reduce', (d) => d <= 0.001, 'about 0.01 ms']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: mode });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const d = await popDuration(page);
    const pass = ok(d);
    if (!pass) failed++;
    console.log(`${mode.padEnd(14)} coin pop ${d} s (want ${want}): ${pass ? 'ok' : 'FAIL'}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks pass');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('failed:', e.message); process.exit(1); });
