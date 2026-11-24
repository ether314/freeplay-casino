// Checks the store-level round feedback, on a fresh page each time: a push (back exactly the stake) gives no glow and no banner; a loss
// (nothing back) gives one loss glow; a win at 1.5 times the stake gives one win glow and no banner. Rounds go through the store as real
// ones do (amounts in cents). The glow is watched through the class on #main, which lasts about 900 ms. Serves the repo on a free port.
// Usage: node tools/playtest/roundglow.cjs   (about 15 seconds)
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
const ROUNDS = {
  push: { back: 500, want: { wins: 0, losses: 0, banners: 0 } },
  loss: { back: 0, want: { wins: 0, losses: 1, banners: 0 } },
  smallWin: { back: 750, want: { wins: 1, losses: 0, banners: 0 } },
};
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { rounds: {}, errors: [] };
  try {
    for (const [name, r] of Object.entries(ROUNDS)) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => report.errors.push(e.message));
      await page.goto(base + '#/lobby', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      report.rounds[name] = await page.evaluate(async (back) => {
        const S = await import('/js/store.js');
        const wait = (ms) => new Promise((rr) => setTimeout(rr, ms));
        const main = document.getElementById('main');
        let wins = 0; let losses = 0;
        // count the glow classes as they are added to the view (a real add, not a later change of the class attribute)
        const origAdd = DOMTokenList.prototype.add;
        DOMTokenList.prototype.add = function (...tokens) {
          if (this === main.classList) {
            if (tokens.includes('fx-win')) wins++;
            if (tokens.includes('fx-lose')) losses++;
          }
          return origAdd.apply(this, tokens);
        };
        S.placeBet(500);
        if (back > 0) S.payout(back);
        S.finishRound();
        await wait(1200);
        DOMTokenList.prototype.add = origAdd;
        const banners = [...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && /^(BIG WIN|MEGA WIN)$/.test(e.textContent.trim())).length;
        return { wins, losses, banners };
      }, r.back);
      await page.close();
    }
    report.ok = Object.entries(ROUNDS).every(([name, r]) => {
      const got = report.rounds[name];
      return got && got.wins === r.want.wins && got.losses === r.want.losses && got.banners === r.want.banners;
    }) && report.errors.length === 0;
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
