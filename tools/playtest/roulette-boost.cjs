// Plays European Roulette and European Roulette Boost: each round clears the table, puts a 1 chip on red, spins, and waits
// for a new result. 12 rounds each. The buttons are clicked as DOM clicks, because a winning spot keeps animating and a
// pointer click waits on it. A result counts only when the message changed from the previous round.
// Usage: node tools/playtest/roulette-boost.cjs   (needs Playwright with Chromium; a round takes about 7 s)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = {};
  try {
    for (const id of ['roulette', 'rouletteboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.chip.c100', { timeout: 15000 });
      // Clicks the first enabled button or spot matching the selector (and text, when given). Returns false if none was clicked.
      const domClick = (selector, text = null) => page.evaluate(([sel, t]) => {
        const el = [...document.querySelectorAll(sel)].find((b) => t === null || b.textContent.trim() === t);
        if (!el || el.disabled) return false;
        el.click();
        return true;
      }, [selector, text]);
      const msgText = () => page.locator('.rl-msg').first().textContent().then((t) => t || '', () => '');
      const msgs = [];
      let fresh = 0, unchanged = 0;
      for (let i = 0; i < 12; i++) {
        const before = await msgText();
        await domClick('button', 'Clear');
        await domClick('.chip.c100');
        await domClick('.spot[data-key="red"]');
        await domClick('button', 'Spin');
        // The message reads "No more bets…" while the wheel spins, then the new result. Wait until the result is a new one.
        await page.waitForFunction((prev) => {
          const t = document.querySelector('.rl-msg')?.textContent || '';
          return t !== prev && !/No more bets/.test(t) && /\d+ (red|black|green)\./.test(t);
        }, before, { timeout: 20000 }).catch(() => {});
        const msg = (await msgText()).slice(0, 90);
        if (msg === before) unchanged++;
        else if (/\d+ (red|black|green)\./.test(msg)) fresh++;
        msgs.push(msg);
      }
      const wins = msgs.filter((m, i) => /You win/.test(m) && (i === 0 || m !== msgs[i - 1])).length;
      out[id] = { rounds: msgs.length, fresh, unchanged, wins, tail: msgs.slice(-2), errors };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
});
