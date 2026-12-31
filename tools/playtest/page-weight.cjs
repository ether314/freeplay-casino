// Image and font bytes a page loads, grouped by folder or file family (art lane, queue 573 item 139): a fresh browser per route and view, every response that is an image, a font or an
// `.svg`/`.webp`/`.png`/`.jpg`/`.woff2` file summed by group, so the heaviest group of a page shows at once.
// Usage: ROUTES=lobby,slots VIEWS=390x844@3,1366x768@1.5,1920x1080@1 node tools/playtest/page-weight.cjs
// Env: ROUTES (default lobby,slots), VIEWS (default 390x844@3,1366x768@1.5,1920x1080@1), SETTLE ms after load (default 3000), SCROLL=1 (also scroll the whole page once and count what the scroll loads, as `scrolled`),
//      TOP (groups listed per row, default 6), LIST=<group> (also print each file of that group with its bytes), JSON=<file> (also write every row as JSON), JOBS (default 3).
// A group is the folder under assets/ (machine, girls, symbols-3d, ...), `bg` for assets/bg-*, or the file's name up to its first dash or digit for a file straight under assets/ (the lobby's tile art).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const ROUTES = (process.env.ROUTES || 'lobby,slots').split(',');
const VIEWS = (process.env.VIEWS || '390x844@3,1366x768@1.5,1920x1080@1').split(',');
const SETTLE = +(process.env.SETTLE || 3000), TOP = +(process.env.TOP || 6), JOBS = +(process.env.JOBS || 3), SCROLL = process.env.SCROLL === '1';
const group = (p) => {
  const m = /^\/assets\/(.+)$/.exec(p);
  if (!m) return /\.woff2?$/.test(p) ? 'fonts' : 'other';
  const rest = m[1];
  if (rest.includes('/')) return rest.split('/')[0];
  if (/^bg-/.test(rest)) return 'bg';
  return rest.replace(/[-\d.].*$/, '') || rest;
};
const rows = [];
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const queue = [];
  for (const r of ROUTES) for (const v of VIEWS) queue.push([r, v]);
  const worker = async () => {
    while (queue.length) {
      const [route, view] = queue.shift();
      const m = /^(\d+)x(\d+)@([\d.]+)$/.exec(view);
      const ctx = await b.newContext({ viewport: { width: +m[1], height: +m[2] }, deviceScaleFactor: +m[3], reducedMotion: 'reduce' });
      const pg = await ctx.newPage();
      let seen = {}, bytes = 0; const files = [];
      const pending = [];
      pg.on('response', (rs) => {
        const u = new URL(rs.url());
        if (!/\.(webp|png|jpe?g|svg|gif|woff2?)$/.test(u.pathname)) return;
        pending.push(rs.body().then((bd) => { const g = group(u.pathname); const e = (seen[g] ??= { bytes: 0, files: 0 }); e.bytes += bd.length; e.files++; bytes += bd.length; if (g === process.env.LIST) files.push(`${u.pathname.replace(/^\/assets\//, '')} ${(bd.length / 1000).toFixed(1)}`); }).catch(() => {}));
      });
      await pg.goto(base + (route === 'lobby' ? '' : '#/' + route), { waitUntil: 'load' });
      await pg.waitForTimeout(SETTLE);
      await Promise.all(pending);
      const first = { total: bytes, groups: JSON.parse(JSON.stringify(seen)) };
      let scrolled = null;
      if (SCROLL) {
        const total = await pg.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += Math.max(300, +m[2] - 100)) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(250); }
        await pg.waitForTimeout(1000);
        await Promise.all(pending);
        scrolled = { total: bytes, groups: seen };
      }
      rows.push({ route, view, first, scrolled, files });
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: JOBS }, worker));
  const kb = (n) => (n / 1000).toFixed(1);
  rows.sort((x, y) => ROUTES.indexOf(x.route) - ROUTES.indexOf(y.route) || VIEWS.indexOf(x.view) - VIEWS.indexOf(y.view));
  for (const r of rows) {
    const top = (g) => Object.entries(g).sort((x, y) => y[1].bytes - x[1].bytes).slice(0, TOP).map(([k, v]) => `${k} ${kb(v.bytes)} KB (${v.files})`).join(', ');
    console.log(`${r.route} ${r.view}: ${kb(r.first.total)} KB at load: ${top(r.first.groups)}`);
    if (r.scrolled) console.log(`${r.route} ${r.view}: ${kb(r.scrolled.total)} KB after a scroll: ${top(r.scrolled.groups)}`);
    if (process.env.LIST) console.log(`  ${process.env.LIST}: ${r.files.join('; ')}`);
  }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rows, null, 1));
  await b.close(); srv.close();
});
