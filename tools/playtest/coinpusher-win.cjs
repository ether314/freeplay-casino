// Checks Coin Pusher's big-drop payoff (the arcade win moments, 2026-12-24). When three or more coins are pushed off within one
// window (600 ms), the game throws a coin burst from the tray (chipBurst) and shows a short "N coins!" plaque, once per run and never
// within 1.5 s of the last. Drops are made at the game's own pace, at random places on the shelf (as coinpusherpush.cjs does), until a
// plaque appears or the time limit is reached. Free play, so nothing is paid. Serves the repo on a free port for the run.
// Usage: node tools/playtest/coinpusher-win.cjs   (about one minute on average; up to about three minutes)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const MAX_MS = 190000;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { errors: [] };
  let ok = false;
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(String(e.message)));
    await page.goto(base + '#/coinpusher', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Drop a coin');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    const result = await page.evaluate(async (maxMs) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const drop = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Drop a coin');
      const t0 = performance.now();
      let drops = 0;
      let plaque = null;
      let burst = 0;
      let lastLayer = null;
      while (performance.now() - t0 < maxMs && !plaque) {
        if (!drop.disabled) {
          const canvas = document.querySelector('canvas');
          if (canvas) {
            const r = canvas.getBoundingClientRect();
            canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + r.width * (0.08 + 0.84 * Math.random()), clientY: r.top + r.height * 0.3, bubbles: true }));
          }
          drop.click();
          drops++;
        }
        await wait(450);
        const p = document.querySelector('.cp-plaque.show');
        if (p) {
          plaque = p.textContent.trim();
          // the burst is thrown with the plaque: a chip layer appears from the tray within a moment
          const until = performance.now() + 600;
          while (performance.now() < until && !burst) {
            const layer = document.querySelector('.fx-chip-layer');
            if (layer && layer !== lastLayer) { burst = layer.querySelectorAll('.fx-chip').length; lastLayer = layer; }
            await wait(30);
          }
        }
      }
      return { drops, plaque, burst, ms: Math.round(performance.now() - t0) };
    }, MAX_MS);
    Object.assign(report, result);
    if (!/^\d+ coins!$/.test(result.plaque || '')) throw new Error(`no "N coins!" plaque in ${result.ms} ms and ${result.drops} drops`);
    if (result.burst < 8) throw new Error(`the big-drop burst had ${result.burst} coins, want at least 8`);
    if (report.errors.length) throw new Error(`page errors: ${report.errors.slice(0, 2).join('; ')}`);
    ok = true;
  } catch (e) {
    report.fail = String(e.message);
  } finally {
    console.log(JSON.stringify({ ok, ...report }));
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
