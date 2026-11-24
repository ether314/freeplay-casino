// Checks the Bingo line's celebration (item 185). A completed line already plays the big-win fanfare; this adds the glow and the
// coin burst (resultGlow and chipBurst). Bingo pays no money, so this is a celebration only. The check turns on Auto call and lets
// the caller run until a line completes (about 40 calls, one every 1.1 seconds; at most 75). Before the win no coin may fly (a card
// with no line throws none); at the win the coin burst must throw at least eight coins, and the view must glow (fx-win). The game's
// own draw is used, so nothing is forced. Serves the repo on a free port for the run only.
// REDUCED_MOTION=1 runs the same game with the reduce preference: the line must still complete and glow, with no coins.
// Usage: node tools/playtest/bingoline.cjs   (about 45 to 90 seconds; REDUCED_MOTION=1 for the reduced-motion case)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const MIN_CHIPS = 8;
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
    const reduce = process.env.REDUCED_MOTION === '1';
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/bingo', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const result = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const auto = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Auto call');
      if (!auto) return { error: 'no Auto call button' };
      auto.click();
      let chipsBeforeWin = 0; let chipsAfterWin = 0; let glow = false; let won = false; let calls = 0; let winAt = 0;
      const t0 = performance.now();
      while (performance.now() - t0 < 120000) {
        await wait(50);
        const chips = document.querySelectorAll('.fx-chip').length;
        if (!won) {
          const msg = document.querySelector('.dice-message.win');
          if (msg && /BINGO after/.test(msg.textContent)) {
            won = true;
            winAt = performance.now();
            calls = Number((msg.textContent.match(/after (\d+)/) || [])[1] || 0);
            // the auto caller stops on a win; press Stop auto too, so the page is quiet afterwards
            const stop = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Stop auto');
            if (stop) stop.click();
          }
          if (!won) chipsBeforeWin = Math.max(chipsBeforeWin, chips); // only the coins seen before the win count here
        } else {
          chipsAfterWin = Math.max(chipsAfterWin, chips);
          if (document.querySelector('.fx-win')) glow = true;
          if (glow && chipsAfterWin >= 8) break;
          if (performance.now() - winAt > 2500) break;
        }
      }
      return { won, calls, chipsBeforeWin, chipsAfterWin, glow };
    });
    Object.assign(report, result);
    report.reducedMotion = reduce;
    report.ok = !result.error && result.won && result.chipsBeforeWin === 0 && (reduce ? result.chipsAfterWin === 0 : result.chipsAfterWin >= MIN_CHIPS) && result.glow && report.errors.length === 0;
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
