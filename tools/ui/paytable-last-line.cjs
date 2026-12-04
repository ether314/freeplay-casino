// Opens each game's Paytable and checks that its last paragraph is not covered by the dialog's Close row (.modal-actions) at rest,
// so a player reads the whole text without scrolling (the fortieth set's UI-W38-1 fault, measured on every route).
// Routes without a Paytable button are skipped. Exits 1 on any covered paragraph.
// Usage: node tools/ui/paytable-last-line.cjs [--ids a,b] [--width N] [--height N] [--report FILE]
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 390)), HEIGHT = Number(arg('--height', 664));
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
  let opened = 0;
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(900);
    const has = await pg.evaluate(() => !!([...document.querySelectorAll('button, a')].find((e) => e.textContent.trim().toLowerCase() === 'paytable' && e.offsetParent !== null)));
    if (!has) continue;
    await pg.evaluate(() => [...document.querySelectorAll('button, a')].find((e) => e.textContent.trim().toLowerCase() === 'paytable' && e.offsetParent !== null).click());
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => {
      const dlg = document.querySelector('.modal .paytable');
      if (!dlg) return { none: true };
      const ps = [...dlg.querySelectorAll('p')].filter((p) => p.offsetParent !== null && p.textContent.trim());
      const last = ps[ps.length - 1];
      const act = document.querySelector('.modal .modal-actions');
      if (!last || !act) return { none: true };
      const a = act.getBoundingClientRect(), l = last.getBoundingClientRect();
      const overlap = Math.min(a.bottom, l.bottom) - Math.max(a.top, l.top);
      return { overlap: Math.round(overlap), text: last.textContent.trim().slice(0, 40) };
    });
    if (!r.none) opened++;
    if (!r.none && r.overlap > 0) rows.push(`COVERED ${id.padEnd(20)} last paragraph under Close by ${r.overlap} px ("${r.text}")`);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(150);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `PAYTABLE-LAST-LINE: clean (${opened} Paytables opened at ${WIDTH} by ${HEIGHT} px; no last paragraph under the Close row)`;
  console.log(report);
  if (arg('--report', null)) fs.writeFileSync(arg('--report', null), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
