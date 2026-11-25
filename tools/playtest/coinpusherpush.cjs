// Checks the coin pusher's three-coin push (item 187, the one coin-pusher cue the feel checks had never driven). The plate pushes
// coins off the edge; a push of three or more plays the `coins` sound (js/games/coinpusher.js), and the view pulses as a win
// (js/fx.js, RESULT_PULSE). Nothing is forced: the check drops coins at the game's own pace, moving the pointer to a random place on
// the shelf before each drop (the drop lands where the pointer was), and waits for a push of three or more, then reads the sound log and
// the view's glow. Free play, so nothing is paid. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/coinpusherpush.cjs   (about one minute on average; up to about three minutes)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const MAX_MS = 190000; // a three-coin push is rare (about one drop in a hundred): most runs see one within a minute, and the limit leaves room for a slow one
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
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/coinpusher', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const result = await page.evaluate(async (maxMs) => {
      const A = await import('/js/audio.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const calls = [];
      A.onSfx((name, arg) => calls.push({ name, arg, t: performance.now() }));
      const drop = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Drop a coin');
      if (!drop) return { error: 'no Drop a coin button' };
      const t0 = performance.now();
      let push = null; let pulse = false; let drops = 0;
      while (performance.now() - t0 < maxMs && !push) {
        if (!drop.disabled) {
          // the drop lands where the pointer last was: move it to a random place on the shelf first, so the coins spread out
          const canvas = document.querySelector('canvas');
          if (canvas) {
            const r = canvas.getBoundingClientRect();
            canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + r.width * (0.08 + 0.84 * Math.random()), clientY: r.top + r.height * 0.3, bubbles: true }));
          }
          drop.click(); drops++;
        }
        await wait(450);
        const hit = calls.find((c) => c.name === 'coins' && c.arg >= 3);
        if (hit) push = { arg: hit.arg, at: Math.round(hit.t - t0) };
      }
      if (push) {
        // the view pulses as a win on a `coins` sound, within a moment of the push
        const until = performance.now() + 1500;
        while (performance.now() < until && !pulse) {
          if (document.getElementById('main')?.classList.contains('fx-win')) pulse = true;
          await wait(40);
        }
      }
      const sizes = {};
      for (const c of calls) if (c.name === 'coin' || c.name === 'coins') sizes[c.name + c.arg] = (sizes[c.name + c.arg] || 0) + 1;
      return { drops, push, pulse, ms: Math.round(performance.now() - t0), sizes };
    }, MAX_MS);
    Object.assign(report, result);
    report.ok = !result.error && !!result.push && result.pulse && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
    await context.close();
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
