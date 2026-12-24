// Checks Gem Stack's new-best celebration (the arcade win moments, 2026-12-24). A run that ends with a new best now reads as a win:
// the message is styled 'dice-message win' and says "New best at N", and the play area throws sparkles and a coin burst (chipBurst,
// winSparkles). A run that ends without a new best keeps the loss styling and throws nothing. The best starts at zero in a fresh
// browser, so the first run that lands a block and then falls is a new best. Drops are made at the game's own pace until one such run
// ends, or the attempt limit is reached. Free play, so nothing is paid. Serves the repo on a free port for the run.
// Usage: node tools/playtest/gemstack-best.cjs   (about one to two minutes; needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const MAX_RUNS = 12;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { runs: [], errors: [] };
  let ok = false;
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
    await context.addInitScript(() => {
      window.__fx = []; // each fx layer the win moment appends, by kind
      document.addEventListener('DOMContentLoaded', () => {
        new MutationObserver((muts) => {
          for (const m of muts) for (const n of m.addedNodes || []) {
            if (n.nodeType === 1 && /fx-(chip|sparkle)-layer/.test(n.className)) window.__fx.push({ kind: n.className, chips: n.querySelectorAll('.fx-chip').length });
          }
        }).observe(document.documentElement, { childList: true, subtree: true });
      });
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(String(e.message)));
    await page.goto(base + '#/gemstack', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const dropReady = () => page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Drop');
      return b && !b.disabled;
    }, null, { timeout: 30000 });
    const msg = () => page.locator('.dice-message').first().evaluate((el) => ({ text: el.textContent.trim(), cls: el.className }));
    let newBest = null;
    for (let run = 0; run < MAX_RUNS && !newBest; run++) {
      if (run > 0) {
        await page.getByRole('button', { name: 'Play again', exact: true }).first().click();
      }
      await dropReady();
      const fxBefore = await page.evaluate(() => window.__fx.length);
      // drop until the run ends: a miss shows Play again, and the message then says how the run went
      for (let drops = 0; drops < 40; drops++) {
        await page.getByRole('button', { name: 'Drop', exact: true }).first().click();
        await page.waitForFunction(() => {
          const again = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Play again');
          return again && !again.hidden;
        }, null, { timeout: 4000 }).catch(() => null);
        const over = await page.evaluate(() => {
          const again = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Play again');
          return !!(again && !again.hidden);
        });
        if (over) break;
        await page.waitForTimeout(400);
        await dropReady().catch(() => null);
      }
      await page.waitForTimeout(700);
      const m = await msg();
      const fxRun = await page.evaluate((from) => window.__fx.slice(from), fxBefore);
      const fx = fxRun.length;
      const chipCounts = fxRun.filter((f) => /fx-chip-layer/.test(f.kind)).map((f) => f.chips);
      report.runs.push({ text: m.text, cls: m.cls, fx, chipCounts });
      if (/New best/.test(m.text)) {
        newBest = { ...m, fx };
        if (!m.cls.includes('win')) throw new Error('a new best was not styled as a win');
        // landing sparkles are in the count too, so the proof is the new-best coin burst: one chip layer of 14 coins
        if (!chipCounts.includes(14)) throw new Error(`a new best threw no 14-coin burst (chip layers: ${JSON.stringify(chipCounts)})`);
        const mainCls = await page.evaluate(() => document.getElementById('main').className);
        if (mainCls.includes('fx-lose')) throw new Error('a new best dimmed the view as a loss');
      } else {
        if (m.cls.includes('win')) throw new Error(`a run without a new best was styled as a win: "${m.text}"`);
        if (fx) throw new Error(`a run without a new best threw ${fx} fx layers`);
      }
    }
    if (!newBest) throw new Error(`no new best in ${MAX_RUNS} runs`);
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
