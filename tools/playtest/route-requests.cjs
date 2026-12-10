// Every route, every failed request (art lane, queue 573 item 154): one browser per job loads the page once, then visits each route by changing the hash and waiting SETTLE ms, and prints every request
// that failed or answered 400 or more (a favicon aside), with the routes that made it, plus the page errors. Run it on a tree with files taken out to prove that nothing loads them (item 154: the 113
// master PNGs), or on the live tree to find a copy a page asks for that is not there.
// Usage: node tools/playtest/route-requests.cjs                         (the repo, every route, about two minutes at 3 jobs)
//        TREE=/path/to/copy ROUTES_FILE=routes.txt JOBS=3 W=390 D=2 SETTLE=900 node tools/playtest/route-requests.cjs
// Env: TREE (the folder to serve, default the repo), ROUTES_FILE (one route id per line, default `node tools/ui/audit.cjs list`), JOBS (default 3), W and D (viewport width, default 390, and density, default 2),
//      SETTLE (ms per route, default 900). Exits 1 when any request failed or any page error was thrown, so it can gate a deletion.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(process.env.TREE || path.join(__dirname, '..', '..'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
const routes = (process.env.ROUTES_FILE ? fs.readFileSync(process.env.ROUTES_FILE, 'utf8') : execFileSync('node', [path.join(__dirname, '..', 'ui', 'audit.cjs'), 'list'], { cwd: path.join(__dirname, '..', '..'), maxBuffer: 1 << 24 }).toString()).split(/\s+/).filter(Boolean);
const JOBS = +(process.env.JOBS || 3), W = +(process.env.W || 390), D = +(process.env.D || 2);
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch();
  const bad = new Map(); let n = 0, errs = 0;
  const queue = routes.slice();
  await Promise.all(Array.from({ length: JOBS }, async () => {
    const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: D });
    const pg = await ctx.newPage();
    let cur = '';
    pg.on('response', (r) => { if (r.status() >= 400) { const u = r.url().replace(base, ''); if (!/favicon/.test(u)) bad.set(u, (bad.get(u) || new Set()).add(cur)); } });
    pg.on('requestfailed', (r) => { const u = r.url().replace(base, ''); bad.set('FAILED ' + u, (bad.get('FAILED ' + u) || new Set()).add(cur)); });
    pg.on('pageerror', () => { errs++; });
    await pg.goto(base);
    while (queue.length) {
      cur = queue.shift();
      await pg.evaluate((id) => { location.hash = '#/' + id; }, cur);
      await pg.waitForTimeout(+(process.env.SETTLE || 900)); n++;
    }
    await ctx.close();
  }));
  await b.close(); srv.close();
  console.log(`routes visited: ${n}, page errors: ${errs}, distinct bad requests: ${bad.size}`);
  for (const [u, s] of bad) console.log('  ' + u + '  <- ' + [...s].slice(0, 4).join(','));
  process.exitCode = bad.size || errs ? 1 : 0;
});
