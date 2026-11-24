// Checks the lottery's win burst (item 182). Lucky Numbers pays no money, so a win is a celebration only: a draw with three or more
// matches throws the coin burst (chipBurst), a losing draw throws none, and reduced motion throws none. The draw is forced: a
// test-only queue feeds randInt (through crypto.getRandomValues, as sealforce.cjs does), and the winning or losing sequence is found
// in the page with the game's own drawBalls and matchCount, so nothing is hard-coded. The picks are 1 to 6. Serves the repo on a
// free port for the run only. Usage: node tools/playtest/arcadeburst.cjs   (about 30 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const MIN_CHIPS = 8; // the burst throws ten coins; eight is the floor the check accepts
const SCENARIOS = [
  { name: 'win (three or more matches)', want: 'win', reduce: false },
  { name: 'loss (under three matches)', want: 'loss', reduce: false },
  { name: 'win with reduced motion', want: 'win', reduce: true },
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { rounds: {}, errors: [] };
  try {
    for (const s of SCENARIOS) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: s.reduce ? 'reduce' : 'no-preference' });
      const page = await context.newPage();
      page.on('pageerror', (e) => report.errors.push(s.name + ': ' + e.message));
      // the test-only queue: while it has values, randInt takes them in order (one per call), as sealforce.cjs does
      await page.addInitScript(() => {
        window.__stopQueue = [];
        const real = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => {
          const q = window.__stopQueue;
          if (q.length && buf instanceof Uint32Array && buf.length === 1) { buf[0] = q.shift(); return buf; }
          return real(buf);
        };
      });
      await page.goto(base + '#/lottery', { waitUntil: 'load' });
      await page.waitForTimeout(900);
      const result = await page.evaluate(async (want) => {
        const R = await import('/js/games/lottery-rules.js');
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const buttons = [...document.querySelectorAll('button')];
        const byText = (t) => buttons.find((b) => b.textContent.trim() === t);
        // pick 1 to 6
        for (let n = 1; n <= 6; n++) { const b = byText(String(n)); if (!b) return { error: 'no cell for ' + n }; b.click(); await wait(30); }
        // find a draw of six values (each one randInt draw) that gives the wanted number of matches
        const mine = [1, 2, 3, 4, 5, 6];
        let seed = 99;
        const lcg = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
        let found = null;
        for (let t = 0; t < 300000 && !found; t++) {
          const seq = [0, 1, 2, 3, 4, 5].map(() => Math.floor(lcg() * 1000000));
          let i = 0;
          const drawn = R.drawBalls(() => seq[i++] / 1000000);
          const k = R.matchCount(mine, drawn);
          if (want === 'win' ? k >= 3 : k < 3) found = { seq, k };
        }
        if (!found) return { error: 'no draw found for ' + want };
        window.__stopQueue = found.seq.slice();
        window.__maxChips = 0;
        const obs = new MutationObserver(() => {
          const n = document.querySelectorAll('.fx-chip').length;
          if (n > window.__maxChips) window.__maxChips = n;
        });
        obs.observe(document.body, { childList: true, subtree: true });
        byText('Draw').click();
        await wait(7000); // the draw animates its six balls, then the result and the burst
        obs.disconnect();
        window.__stopQueue = [];
        return { matches: found.k, chips: window.__maxChips };
      }, s.want);
      const r = { ...result, want: s.want, reduce: s.reduce };
      if (r.error) r.ok = false;
      else r.ok = s.want === 'win' && !s.reduce ? r.chips >= MIN_CHIPS : r.chips === 0;
      report.rounds[s.name] = r;
      await context.close();
    }
    report.ok = Object.values(report.rounds).every((r) => r.ok) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
