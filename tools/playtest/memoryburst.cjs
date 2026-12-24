// Checks the Gem Pairs board-clear burst (item 184). Gem Pairs pays no money, so clearing the board is a celebration only: the
// coin burst (chipBurst) flies once, when the eighth pair is found, and not part-way through. The driver starts a game and clears
// the board pair by pair: it reads each hidden card's face from the page and turns over two cards that show the same picture, the
// way tools/playtest/feelcover.cjs does. Halfway (four pairs) no coin may have flown; at the end the burst must throw at least eight
// coins, and the page must say "All pairs found". Serves the repo on a free port for the run only.
// REDUCED_MOTION=1 runs the same board with the reduce preference: the board must still clear and show its result, with no coins.
// Usage: node tools/playtest/memoryburst.cjs   (about 15 seconds; REDUCED_MOTION=1 for the reduced-motion case)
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
    await page.goto(base + '#/memory', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      window.__maxChips = 0;
      new MutationObserver(() => {
        const n = document.querySelectorAll('.fx-chip').length;
        if (n > window.__maxChips) window.__maxChips = n;
      }).observe(document.body, { childList: true, subtree: true });
    });
    const start = page.locator('button', { hasText: /^Start$/ }).first();
    await start.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(600);
    const cleared = [];
    for (let pair = 1; pair <= 8; pair++) {
      const ok = await page.evaluate(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const cards = [...document.querySelectorAll('#main button.gp-card')];
        const hidden = cards.filter((b) => !b.classList.contains('up') && !b.disabled);
        const src = (b) => b.querySelector('img')?.getAttribute('src') || '';
        for (let i = 0; i < hidden.length; i++) for (let j = i + 1; j < hidden.length; j++) {
          if (src(hidden[i]) && src(hidden[i]) === src(hidden[j])) {
            hidden[i].click(); await wait(120); hidden[j].click(); await wait(1000);
            return true;
          }
        }
        return false;
      });
      if (!ok) { report.errors.push('no pair found at pair ' + pair); break; }
      cleared.push(pair);
      if (pair === 4) report.chipsAtHalf = await page.evaluate(() => window.__maxChips);
    }
    await page.waitForTimeout(3000);
    report.pairsCleared = cleared.length;
    report.chipsAtEnd = await page.evaluate(() => window.__maxChips);
    report.finishText = await page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, .mg-title, .mg-result, [role="dialog"] *')].map((e) => e.textContent.trim()).filter((t) => t && t.length < 80).slice(0, 8));
    report.allPairsFound = report.finishText.some((t) => /All pairs found|Perfect pairs|First score|best|Best/.test(t));
    report.reducedMotion = reduce;
    report.ok = report.pairsCleared === 8 && report.chipsAtHalf === 0 && (reduce ? report.chipsAtEnd === 0 : report.chipsAtEnd >= MIN_CHIPS) && report.allPairsFound && report.errors.length === 0;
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
