// For every route with a result line (.dice-message), fires the coin shower from the page (js/fx.js coinShower) and checks that
// the line is the element at its centre, so a coin never takes the pointer on the result. The paint order (the line above the
// shower's layer) is the css rule UI-W48-1 in css/app.css; this check covers the pointer side for every route.
// Usage: node tools/ui/shower-line.cjs [--ids a,b] [--width N] [--height N] [--report FILE]    It exits 1 on any finding.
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
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
if (arg('--ids', null)) { const want = new Set(arg('--ids', null).split(',')); ids = ids.filter((id) => want.has(id)); }

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  const rows = [];
  let checked = 0;
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(800);
    const r = await pg.evaluate(async () => {
      const msg = document.querySelector('.dice-message');
      if (!msg || msg.offsetParent === null) return null;
      msg.textContent = 'Shower check line';
      msg.scrollIntoView({ block: 'center' });
      await new Promise((ok) => setTimeout(ok, 150));
      const fx = await import('/js/fx.js');
      fx.coinShower(110);
      await new Promise((ok) => setTimeout(ok, 350));
      const rc = msg.getBoundingClientRect();
      const x = rc.left + rc.width / 2, y = rc.top + rc.height / 2;
      const e = document.elementFromPoint(x, y);
      return { hit: !!(e && msg.contains(e)), tag: e ? e.tagName + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).slice(0, 40) : 'none' };
    });
    if (!r) continue;
    checked++;
    if (!r.hit) rows.push(`BLOCKED ${id.padEnd(20)} the result line's centre is ${r.tag}`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `SHOWER-LINE: clean (${checked} routes with a result line; the line is the pointer target at its centre under the coin shower)`;
  console.log(report);
  if (arg('--report', null)) fs.writeFileSync(arg('--report', null), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
