// Plays Let It Ride and Let It Ride Boost: each round clears the bet, puts a 1 chip on, deals, makes both decisions (ride, then
// withdraw, alternating over the rounds), and waits for the result. 12 rounds each. Clicks go through the DOM. A round counts only
// when the message went to "Dealing…" and then to a result, so a message left over from the last round is never counted.
// Usage: node tools/playtest/letitride-boost.cjs   (needs Playwright with Chromium)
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
    for (const id of ['letitride', 'letitrideboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.chip.c100', { timeout: 15000 });
      // Clicks the first matching button (or chip) whose text matches, when given. Returns false if nothing was clicked.
      const domClick = (selector, text = null) => page.evaluate(([sel, t]) => {
        const el = [...document.querySelectorAll(sel)].find((b) => t === null || b.textContent.trim() === t);
        if (!el || el.disabled) return false;
        el.click();
        return true;
      }, [selector, text]);
      const msgs = [];
      let fresh = 0;
      for (let i = 0; i < 12; i++) {
        await domClick('button', 'Clear');
        await domClick('.chip.c100');
        await domClick('button', 'Deal');
        // The message reads "Dealing…" as the cards go out, then the first decision is asked.
        const started = await page.waitForFunction(() => document.querySelector('.dice-message')?.textContent === 'Dealing…', null, { timeout: 3000 })
          .then(() => true, () => false);
        // Two decisions: the first bet, then the second. Ride is button 0 and withdraw is button 1; alternate them by round.
        for (const k of [i % 2, (i + 1) % 2]) {
          await page.waitForFunction(() => { const b = document.querySelectorAll('.lr-choice'); return b.length > 0 && !b[0].disabled; }, null, { timeout: 20000 }).catch(() => {});
          await page.evaluate((idx) => document.querySelectorAll('.lr-choice')[idx].click(), k);
        }
        await page.waitForFunction(() => {
          const t = document.querySelector('.dice-message')?.textContent || '';
          return t !== 'Dealing…' && /You win|Not this time|Returned/.test(t);
        }, null, { timeout: 20000 }).catch(() => {});
        const msg = ((await page.locator('.dice-message').first().textContent().catch(() => '')) || '').slice(0, 90);
        if (started && /You win|Not this time|Returned/.test(msg)) fresh++;
        msgs.push(msg);
      }
      const wins = msgs.filter((m) => /You win/.test(m)).length;
      out[id] = { rounds: msgs.length, fresh, wins, tail: msgs.slice(-2), errors };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
});
