// Checks that rapid wins leave no coin layers behind (item 192). Ten rounds, 200 milliseconds apart, each returning three times the
// stake, go through the store (placeBet, payout, finishRound), as a real round does. Each round must throw exactly one burst (one
// layer of coins, fx-chip-layer), and after 3.5 seconds no layer and no coin may be left on the page. Serves the repo on a free port
// for the run only. Usage: node tools/playtest/rapidburst.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const ROUNDS = 10;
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
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const result = await page.evaluate(async (rounds) => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      let layersCreated = 0; let maxLayers = 0; let maxChips = 0;
      const obs = new MutationObserver((records) => {
        for (const rec of records) for (const node of rec.addedNodes) {
          if (node.nodeType === 1 && node.classList.contains('fx-chip-layer')) layersCreated++;
        }
        maxLayers = Math.max(maxLayers, document.querySelectorAll('.fx-chip-layer').length);
        maxChips = Math.max(maxChips, document.querySelectorAll('.fx-chip').length);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      for (let i = 0; i < rounds; i++) {
        // amounts are in cents: a bet of 500 returns 1500, three times the stake
        S.placeBet(500);
        S.payout(1500);
        S.finishRound();
        await wait(200);
      }
      await wait(3500);
      obs.disconnect();
      return {
        layersCreated,
        maxLayersAtOnce: maxLayers,
        maxChipsAtOnce: maxChips,
        layersLeft: document.querySelectorAll('.fx-chip-layer').length,
        chipsLeft: document.querySelectorAll('.fx-chip').length,
      };
    }, ROUNDS);
    Object.assign(report, result);
    report.expectedLayers = ROUNDS;
    report.ok = result.layersCreated === ROUNDS && result.layersLeft === 0 && result.chipsLeft === 0 && report.errors.length === 0;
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
