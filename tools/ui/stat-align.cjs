// Checks that the value of each stat box in a row lines up with the others in that row (the dice, mini-game and arcade stat boxes),
// at 390 px by 844 px by default. A row is the boxes whose tops fall within 4 px of each other; a row whose values sit more than
// 2 px apart is reported. Exits 1 on any finding. The twenty-eighth-to-thirty-eighth set's probe, committed as a check (ui lane, set 38).
// Usage: node tools/ui/stat-align.cjs [--ids a,b] [--width N] [--height N] [--report FILE]
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 390)), HEIGHT = Number(arg('--height', 844));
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
let ids = ['lobby', ...execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean)];
for (const extra of ['progress', 'arcade', 'play-money']) if (!ids.includes(extra)) ids.push(extra);
if (arg('--ids', null)) { const want = new Set(arg('--ids', null).split(',')); ids = ids.filter((id) => want.has(id)); }

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  const rows = [];
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(700);
    const found = await pg.evaluate(() => {
      const out = [];
      const boxes = [...document.querySelectorAll('.dice-stat, .gs-stat, .mg-stat')].filter((e) => e.offsetParent !== null);
      const rowsMap = new Map();
      for (const bx of boxes) {
        const v = bx.querySelector('strong, .value, b');
        if (!v) continue;
        const key = Math.round(bx.getBoundingClientRect().top / 4);
        if (!rowsMap.has(key)) rowsMap.set(key, []);
        rowsMap.get(key).push(Math.round(v.getBoundingClientRect().top));
      }
      for (const [k, tops] of rowsMap) {
        if (tops.length < 2) continue;
        const spread = Math.max(...tops) - Math.min(...tops);
        if (spread > 2) out.push({ row: k * 4, tops, spread });
      }
      return out;
    });
    for (const x of found) rows.push(`MISALIGN ${id.padEnd(20)} row at ${x.row} px: value tops ${x.tops.join(', ')} (spread ${x.spread} px)`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `STAT-ALIGN: clean (${ids.length} routes at ${WIDTH} by ${HEIGHT} px, every stat row's values share a top within 2 px)`;
  console.log(report);
  if (arg('--report', null)) fs.writeFileSync(arg('--report', null), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
