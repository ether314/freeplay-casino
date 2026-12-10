// Horse Race and Horse Race Boost: no lane (`.hr-track .hr-lane`) is wider than the 528 px the track ladder is read at. The copies in assets/bg-track-<width>.webp are planned and
// checked against a 528 px draw by tools/assets/backdrop-ladders.py (family `track`, an OVERRIDES entry, because the lane is not a `cover` background and the box probe skips it);
// a wider lane would draw them below the 42 dB bar. Opens both routes at ten window widths and exits 1 on any lane over 528.5 px or when a route has no six lanes.
// (art lane, queue 573 item 172)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '../..');
const LIMIT = 528.5;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); let bad = 0, widest = 0, reads = 0;
  for (const route of ['horses', 'horsesboost']) for (const [W, H] of [[320, 568], [360, 640], [390, 844], [430, 932], [600, 900], [768, 1024], [1024, 768], [1280, 800], [1366, 768], [1920, 1080]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H } }); const pg = await ctx.newPage();
    await pg.goto(`http://127.0.0.1:${srv.address().port}/#/${route}`); await pg.waitForTimeout(1200);
    const w = await pg.$$eval('.hr-track .hr-lane', (a) => a.map((e) => e.getBoundingClientRect().width));
    reads++;
    if (w.length !== 6) { bad++; console.log(`${route}@${W}: ${w.length} lanes, expected 6`); }
    for (const x of w) { widest = Math.max(widest, x); if (x > LIMIT) { bad++; console.log(`${route}@${W}: a lane is ${x.toFixed(1)} px wide, over ${LIMIT}`); break; } }
    await ctx.close();
  }
  console.log(`RESULT track-lane-width: ${bad} findings (${reads} windows, widest lane ${widest.toFixed(1)} px)`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
