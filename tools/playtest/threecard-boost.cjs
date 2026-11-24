// Plays Three Card Poker and Three Card Poker Boost: each hand clears the ante, puts a 1 chip on it, deals, then plays on
// even rounds and folds on odd ones (6 of each). Clicks go through the DOM. A hand counts only when the message went to
// "Dealing…", then to the decision, then to a result, so a message left over from the last hand is never counted.
// Usage: node tools/playtest/threecard-boost.cjs   (needs Playwright with Chromium)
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
    for (const id of ['threecard', 'threecardboost']) {
      const errors = [];
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForSelector('.chip.c100', { timeout: 15000 });
      // Clicks the first matching button or element whose text matches, when given. Returns false if nothing was clicked.
      const domClick = (selector, text = null) => page.evaluate(([sel, t]) => {
        const el = [...document.querySelectorAll(sel)].find((b) => t === null || b.textContent.trim() === t);
        if (!el || el.disabled) return false;
        el.click();
        return true;
      }, [selector, text]);
      const hands = [];
      for (let i = 0; i < 12; i++) {
        const play = i % 2 === 0;
        await domClick('button', 'Clear');
        await domClick('.chip.c100');
        if (!(await domClick('button', 'Deal'))) await domClick('button', 'Deal again');
        // The decision buttons appear once the player's hand is dealt.
        const decided = await page.waitForFunction(() => {
          const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Fold');
          return !!b && !b.hidden;
        }, null, { timeout: 15000 }).then(() => true, () => false);
        if (decided) await domClick('button', play ? 'Play' : 'Fold');
        await page.waitForFunction(() => {
          const t = document.querySelector('.dice-message')?.textContent || '';
          return t.length > 0 && !/^Dealing…|^You have /.test(t);
        }, null, { timeout: 20000 }).catch(() => {});
        const el = page.locator('.dice-message').first();
        const text = ((await el.textContent().catch(() => '')) || '').slice(0, 100);
        const cls = (await el.getAttribute('class').catch(() => '')) || '';
        hands.push({ play, decided, text, win: /\bwin\b/.test(cls), lose: /\blose\b/.test(cls) });
      }
      out[id] = {
        hands: hands.length,
        decided: hands.filter((h) => h.decided).length,
        played: hands.filter((h) => h.decided && h.play).length,
        folded: hands.filter((h) => h.decided && !h.play).length,
        wins: hands.filter((h) => h.win).length,
        losses: hands.filter((h) => h.lose).length,
        tail: hands.slice(-2).map((h) => `${h.play ? 'play' : 'fold'}: ${h.text}`),
        errors,
      };
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
});
