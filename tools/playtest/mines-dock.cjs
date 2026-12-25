// Checks the Mines mine-count buttons (the three .dice-mode buttons: 3, 5 and 10 mines) sit wholly above the sticky bet dock at rest,
// at phone sizes 390 by 844, 390 by 740 and 360 by 800, on both #/mines and #/minesboost. A button is judged clear when its bottom edge is
// above the dock's top edge and elementFromPoint at its centre returns the button itself (not the dock or another layer). After a scroll to
// the end of the page each button must be clear too. The dock is checked before a round (Start), with
// a large stake, with a ₿10,000.00 amount set as text (the balance cannot reach it here), and during a round (Cash out, also with that amount).
// In every state the bet line must be one row, and the 'live' states fail unless a round is really on.
// Serves the repo on a free port for the run only. Exits 1 on any covered button.
// Usage: node tools/playtest/mines-dock.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 390, height: 740 },
  { width: 360, height: 800 },
];
const ROUTES = ['#/mines', '#/minesboost'];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const failures = [];
  const report = [];
  const errors = [];
  try {
    for (const vp of VIEWPORTS) {
      for (const route of ROUTES) {
        const page = await browser.newPage({ viewport: vp });
        page.on('pageerror', (e) => errors.push(`${vp.width}x${vp.height} ${route}: ${e.message}`));
        await page.goto(base + route, { waitUntil: 'load' });
        await page.waitForTimeout(900);
        for (const state of ['rest', 'big stake', 'huge stake', 'live', 'huge live', 'scrolled']) {
          if (state === 'big stake') {
            for (let i = 0; i < 8; i++) await page.click('.game.mines .chips .chip:last-child');
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          // text only: the next chip press or new round writes the real stake back
          if (state === 'huge stake' || state === 'huge live') await page.evaluate(() => { document.querySelector('.game.mines .bet-amount').textContent = '₿10,000.00'; window.scrollTo(0, 0); });
          if (state === 'live') await page.click('.game.mines .bet-line .chip, .game.mines .chips .chip').then(() => page.click('.game.mines .bet-line .btn-primary:visible'));
          if (state === 'live') await page.evaluate(() => window.scrollTo(0, 0));
          if (state === 'scrolled') await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await page.waitForTimeout(300);
          const data = await page.evaluate(() => {
            const game = document.querySelector('section.game');
            const dock = game && game.querySelector('.bj-panel');
            if (!dock) return { error: 'no bet dock' };
            const top = dock.getBoundingClientRect().top;
            const height = (s) => { const e = game.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
            const line = game.querySelector('.bet-line');
            const controls = [...line.children].filter((e) => e.getBoundingClientRect().width > 2);
            const middles = controls.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
            return {
              live: !!game.querySelector('.mn-grid.live'),
              stake: game.querySelector('.bet-amount').textContent,
              oneRow: Math.max(...middles) - Math.min(...middles) < 4,
              overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              small: Math.min(...[...line.querySelectorAll('button')].filter((b) => b.offsetWidth).map((b) => Math.min(b.offsetWidth, b.offsetHeight))),
              sizes: ['.game-head', '.mn-readout', '.mn-grid', '.dice-message', '.dice-modes', '.bj-panel', '.chips', '.bet-line'].map((s) => `${s} ${height(s)}`).join(', '),
              rows: [...game.querySelectorAll('.dice-modes .dice-mode')].map((b) => {
                const r = b.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return { label: b.textContent.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), dockTop: Math.round(top), hitsButton: !!hit && (hit === b || b.contains(hit)) };
              }),
            };
          });
          const tag = `${vp.width}x${vp.height} ${route} ${state}`;
          if (data.error) { failures.push(`${tag}: ${data.error}`); continue; }
          report.push(`${tag} sizes: ${data.sizes}, stake ${data.stake}`);
          if ((state === 'live' || state === 'huge live') && !data.live) failures.push(`${tag}: no round is on`);
          if (data.overflow > 0) failures.push(`${tag}: the page scrolls sideways by ${data.overflow} px`);
          if (data.small < 44) failures.push(`${tag}: a bet line button is ${data.small} px, under the 44 px tap size`);
          report.push(`${tag} bet line ${data.oneRow ? 'one row' : 'wrapped'}`);
          if (!data.oneRow) failures.push(`${tag}: the bet line wrapped (stake ${data.stake})`);
          if (data.rows.length !== 3) failures.push(`${tag}: expected 3 mine-count buttons, found ${data.rows.length}`);
          for (const r of data.rows) {
            const clear = r.bottom <= r.dockTop && r.hitsButton;
            report.push(`${tag} "${r.label}" y ${r.top}-${r.bottom} dock ${r.dockTop} ${clear ? 'clear' : 'COVERED'}`);
            if (!clear) failures.push(`${tag} "${r.label}" covered by the dock (y ${r.top}-${r.bottom}, dock top ${r.dockTop})`);
          }
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  report.forEach((l) => console.log(l));
  errors.forEach((l) => console.log('pageerror ' + l));
  if (failures.length || errors.length) {
    failures.forEach((l) => console.log('FAIL ' + l));
    process.exit(1);
  }
  console.log('mines-dock: all mine-count buttons clear of the dock');
});
