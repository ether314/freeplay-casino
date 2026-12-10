// Scratch Card and Scratch Card Boost: the foil shows on the idle grid (9), stays on when live (9, filter none), is gone on a finished card (0) and returns on the next buy (9). Exits 1 on any other count.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '../..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const r of ['scratch', 'scratchboost']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/#/${r}`); await pg.waitForTimeout(1500);
    const shown = () => pg.$$eval('.sc-foil', (a) => a.filter((f) => getComputedStyle(f).display !== 'none').length);
    const states = [];
    states.push(['idle', await shown()]);
    await pg.click('.chip'); await pg.click('text=Buy card'); await pg.waitForTimeout(400);
    states.push(['live', await shown()]);
    const live = await pg.$eval('.sc-foil', (f) => getComputedStyle(f).filter);
    await pg.click('text=Reveal all'); await pg.waitForTimeout(900);
    states.push(['done', await shown()]);
    await pg.click('text=Buy card'); await pg.waitForTimeout(400);
    states.push(['live2', await shown()]);
    const exp = { idle: 9, live: 9, done: 0, live2: 9 };
    for (const [k, v] of states) if (v !== exp[k]) bad++;
    console.log(r, JSON.stringify(states), 'live filter:', live, errs.length ? errs.join('|') : 'no errors');
    await ctx.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
