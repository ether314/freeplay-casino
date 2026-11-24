// Compares the return a game screen states in its header ("102% return") with every return its body
// text states ("The return is 96.15% on average", "Each pick returns 102% on average") on every route.
// A body figure is compared with the header at the header's own precision: a header of "96%" agrees
// with a body of 96.15, and a header of "101.99%" must match a body of 101.99 to two places.
// A body figure that rounds differently is printed as a MISMATCH.
// Usage: node tools/ui/return-text.cjs
// Exits 1 when any mismatch is found. Routes without a header return (the lobby, the cashier and
// other non-game screens) are skipped and counted. A fix is a copy change in the game's own file,
// which the games lane owns: name the file in the commit message.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
const ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      const r = await pg.evaluate(() => {
        const header = document.querySelector('.game-head');
        const headerText = header ? header.innerText : '';
        const h = headerText.match(/(\d+(?:\.\d+)?)%\s*return/i);
        const bodyText = (document.querySelector('main') || document.body).innerText;
        const body = [...bodyText.matchAll(/returns?\s+(?:is\s+)?(\d+(?:\.\d+)?)%/gi)].map((m) => m[1]);
        return { header: h ? h[1] : null, body };
      });
      rows.push({ id, r });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let withHeader = 0, checked = 0, mismatches = 0;
  for (const { id, r } of rows) {
    if (r.header === null) continue;
    withHeader++;
    const dp = (r.header.split('.')[1] || '').length;
    for (const v of r.body) {
      checked++;
      if (Number(v).toFixed(dp) !== Number(r.header).toFixed(dp)) {
        mismatches++;
        console.log(`MISMATCH ${id.padEnd(22)} header ${r.header}%  body ${v}%`);
      }
    }
  }
  console.log(`routes ${ids.length}; with a header return ${withHeader}; body returns checked ${checked}; mismatches ${mismatches}`);
  process.exit(mismatches ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
