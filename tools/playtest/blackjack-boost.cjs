// Plays Blackjack and Blackjack Boost: each round sets a 1 chip bet, deals, stands (a natural ends the round at once), and
// waits for the bet panel to come back. 12 rounds each. Clicks go through the DOM. A round counts only when the message went
// to "Dealing…" and then to a result, so a message left over from the last round is never counted.
// Usage: node tools/playtest/blackjack-boost.cjs   (needs Playwright with Chromium)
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
    for (const id of ['blackjack', 'blackjackboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.chip.c100', { timeout: 15000 });
      // Clicks the first matching button whose text matches (or any button when none is given). Returns false if nothing was clicked.
      const domClick = (selector, text = null) => page.evaluate(([sel, t]) => {
        const el = [...document.querySelectorAll(sel)].find((b) => t === null || b.textContent.trim() === t);
        if (!el || el.disabled) return false;
        el.click();
        return true;
      }, [selector, text]);
      const rounds = [];
      let fresh = 0;
      for (let i = 0; i < 12; i++) {
        await domClick('button', 'Clear');
        await domClick('.chip.c100');
        await domClick('button', 'Deal');
        const started = await page.waitForFunction(() => (document.querySelector('.bj-message')?.textContent || '') === 'Dealing…', null, { timeout: 3000 })
          .then(() => true, () => false);
        // Stand when the player can act; a natural ends the round without a decision.
        await page.waitForFunction(() => {
          const stand = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Stand');
          const deal = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deal');
          return (!!stand && !stand.disabled && stand.offsetParent !== null) || (!!deal && deal.offsetParent !== null && !deal.disabled);
        }, null, { timeout: 20000 }).catch(() => {});
        await domClick('button', 'Stand');
        // The round is over when the bet panel (with Deal) is back.
        await page.waitForFunction(() => {
          const deal = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deal');
          return !!deal && deal.offsetParent !== null && !deal.disabled;
        }, null, { timeout: 30000 }).catch(() => {});
        const el = page.locator('.bj-message').first();
        const text = ((await el.textContent().catch(() => '')) || '').slice(0, 100);
        const cls = (await el.getAttribute('class').catch(() => '')) || '';
        if (started && text.length > 0 && text !== 'Dealing…') fresh++;
        rounds.push({ text, win: /\bwin\b/.test(cls), lose: /\blose\b/.test(cls) });
      }
      out[id] = {
        rounds: rounds.length,
        fresh,
        wins: rounds.filter((r) => r.win).length,
        losses: rounds.filter((r) => r.lose).length,
        tail: rounds.slice(-2).map((r) => r.text),
        errors,
      };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
});
