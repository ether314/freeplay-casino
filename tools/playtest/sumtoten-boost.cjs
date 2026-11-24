// Plays Sum to Ten and Sum to Ten Boost: each round picks the next count (2, 3, 4, 5+, cycling), sets a 1 chip stake, rolls and
// waits for the result. 12 rounds each. Clicks go through the DOM. A round counts only when the message went to "Rolling…" and then
// to a result, so a message left over from the last round is never counted.
// Usage: node tools/playtest/sumtoten-boost.cjs   (needs Playwright with Chromium)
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
    for (const id of ['sumtoten', 'sumtotenboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.st-pick', { timeout: 15000 });
      // Clicks the first matching button whose text starts with the given prefix (or any button when none is given).
      const domClick = (selector, prefix = null) => page.evaluate(([sel, p]) => {
        const el = [...document.querySelectorAll(sel)].find((b) => p === null || b.textContent.trim().startsWith(p));
        if (!el || el.disabled) return false;
        el.click();
        return true;
      }, [selector, prefix]);
      const picks = [{ k: 2, p: '2 rolls ·' }, { k: 3, p: '3 rolls ·' }, { k: 4, p: '4 rolls ·' }, { k: 5, p: '5+ rolls ·' }];
      const rounds = [];
      let fresh = 0;
      for (let i = 0; i < 12; i++) {
        const pick = picks[i % 4];
        await domClick('button', 'Clear');
        await domClick('.chip.c100');
        await domClick('.st-pick', pick.p);
        await domClick('button', 'Roll');
        const started = await page.waitForFunction(() => document.querySelector('.dice-message')?.textContent === 'Rolling…', null, { timeout: 3000 })
          .then(() => true, () => false);
        await page.waitForFunction(() => {
          const t = document.querySelector('.dice-message')?.textContent || '';
          return t !== 'Rolling…' && t.length > 0;
        }, null, { timeout: 25000 }).catch(() => {});
        const el = page.locator('.dice-message').first();
        const text = ((await el.textContent().catch(() => '')) || '').slice(0, 100);
        const cls = (await el.getAttribute('class').catch(() => '')) || '';
        if (started && text.length > 0) fresh++;
        rounds.push({ pick: pick.k, text, win: /\bwin\b/.test(cls) });
      }
      out[id] = {
        rounds: rounds.length,
        fresh,
        wins: rounds.filter((r) => r.win).length,
        byPick: Object.fromEntries([2, 3, 4, 5].map((k) => [k, rounds.filter((r) => r.pick === k).length])),
        tail: rounds.slice(-2).map((r) => `${r.pick}: ${r.text}`),
        errors,
      };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
});
