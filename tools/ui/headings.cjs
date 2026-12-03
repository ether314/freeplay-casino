// Checks the screen's title heading on the lobby and every game screen at 390 px. A screen has one visible h1; a mini-game
// with no h1 has exactly one visible h2 instead. A route with neither (a cabinet plaque that is not a heading) is listed as ROW.
// Usage: node tools/ui/headings.cjs [--ids a,b] [--report FILE]    It exits 1 when any row is listed.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
ids = ['lobby', ...ids];
if (arg('--ids')) { const want = new Set(arg('--ids').split(',')); ids = ids.filter((id) => want.has(id)); }

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  const rows = [];
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    // a title can fade in after load: wait (up to 3 s) for a visible heading, then measure; a fixed wait read it too early
    await pg.waitForFunction(() => [...document.querySelectorAll('h1, h2, [role="heading"]')].some((e) => e.offsetParent !== null && !e.classList.contains('sr') && !e.closest('[aria-hidden="true"]')), null, { timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(150);
    const [h1, h2] = await pg.evaluate(() => { const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null && !e.classList.contains('sr') && !e.closest('[aria-hidden="true"]')).length; return [vis('h1, [role="heading"][aria-level="1"]'), vis('h2, [role="heading"][aria-level="2"]')]; });
    if (!(h1 === 1 || (h1 === 0 && h2 === 1))) rows.push(`ROW ${id.padEnd(20)} h1 ${h1}, h2 ${h2}`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `HEADINGS: clean (${ids.length} routes at 390 px, one title heading each)`;
  console.log(report);
  if (arg('--report')) fs.writeFileSync(arg('--report'), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
