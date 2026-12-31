// Checks that a Plinko win moment is judged by each ball's own stake while other balls are still falling. Three balls go in
// at 500 cents each. The first lands at twice its stake: no cue. The second lands at five times its stake while the third is
// still in the air: it must get the five-times 'coins' cue and a small family win layer, as if it were alone. Then a five-times
// ball and a zero ball land in one task: the five-times ball still gets its own cue and layer, not the pair judged as 2.5 times. Each landing
// goes through the store the way js/games/plinko.js land() sends it: payout, the 'freeplay:round' event with the ball's own
// figures, then finishRound. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/plinko-multiball.cjs   (about 10 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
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
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.addInitScript(() => { window.__sfxLog = []; });
    await page.goto(base + '#/plinko', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    report.result = await page.evaluate(async () => {
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const coins = () => window.__sfxLog.filter((c) => c.name === 'coins').length;
      const tiers = [];
      new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) if (n.classList?.contains('fxf-layer')) tiers.push(n.dataset.tier);
      }).observe(document.body, { childList: true, subtree: true });
      const land = (stake, ret) => {
        S.payout(ret);
        dispatchEvent(new CustomEvent('freeplay:round', { detail: { stake, ret } }));
        S.finishRound({ stake });
      };
      S.placeBet(500); S.placeBet(500); S.placeBet(500); // three balls in the air
      await wait(50);
      land(500, 1000); // the first ball lands at twice its stake: no cue
      await wait(300);
      const afterTwo = { coins: coins(), tiers: tiers.slice() };
      window.__sfxLog = [];
      tiers.length = 0;
      land(500, 2500); // the second ball lands at five times its stake while the third still falls
      await wait(300);
      const atFive = { coins: coins(), tiers: tiers.slice() };
      // two more balls in the air; a five-times ball and a zero ball land in the same task (a stalled frame): the five-times
      // ball must still get its own coin cue and small layer, judged on its own, not on the pair's summed 2.5 times
      S.placeBet(500); S.placeBet(500);
      await wait(50);
      window.__sfxLog = [];
      tiers.length = 0;
      land(500, 2500); land(500, 0);
      await wait(300);
      const together = { coins: coins(), tiers: tiers.slice() };
      return { afterTwo, atFive, together };
    });
    const r = report.result;
    report.ok = r.afterTwo.coins === 0 && r.afterTwo.tiers.length === 0
      && r.atFive.coins === 1 && r.atFive.tiers.includes('small')
      && r.together.coins === 1 && r.together.tiers.length === 1 && r.together.tiers[0] === 'small'
      && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
