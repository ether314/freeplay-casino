// Measures the gap above and below each game's picture (the .ck-screen, .cf-screen, .mn-screen,
// .dt-felt or .dice-felt block) at 390 px, on every route that has one.
// Usage: node tools/ui/picture-gap.cjs [--min 10]
// Prints one line per route, then a summary. Exits 1 when any picture sits closer than --min px to a
// neighbour (default 10). Gaps above 10 are not faults; they are listed so a change can be judged.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const WIDTH = Number((process.argv.includes('--width') && process.argv[process.argv.indexOf('--width') + 1]) || 390);
// --height N sets the viewport height (default 844; the twenty-eighth set item 4 runs 640)
const HEIGHT = Number((process.argv.includes('--height') && process.argv[process.argv.indexOf('--height') + 1]) || 844);
const MIN = Number((process.argv.includes('--min') && process.argv[process.argv.indexOf('--min') + 1]) || 10);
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
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// --ids a,b limits the routes (route ids as audit.cjs lists them); without it, every route
const idsFilter = process.argv.includes('--ids') ? new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim())) : null;
if (idsFilter) ids = ids.filter((id) => idsFilter.has(id));

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => {
        const vis = (e) => e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none';
        const pic = [...document.querySelectorAll('.ck-screen, .cf-screen, .mn-screen, .dt-felt, .dice-felt')].find(vis);
        if (!pic) return null;
        let prev = pic.previousElementSibling; while (prev && !vis(prev)) prev = prev.previousElementSibling;
        let nxt = pic.nextElementSibling; while (nxt && !vis(nxt)) nxt = nxt.nextElementSibling;
        const pr = pic.getBoundingClientRect();
        return {
          above: prev ? Math.round(pr.top - prev.getBoundingClientRect().bottom) : null,
          below: nxt ? Math.round(nxt.getBoundingClientRect().top - pr.bottom) : null,
          prev: prev ? String(prev.className).slice(0, 20) : '-',
          pic: String(pic.className).slice(0, 22),
          next: nxt ? String(nxt.className).slice(0, 20) : '-',
        };
      });
      rows.push({ id, r });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let pictures = 0, faults = 0;
  for (const { id, r } of rows) {
    if (!r) continue;
    pictures++;
    const bad = (r.above !== null && r.above < MIN) || (r.below !== null && r.below < MIN);
    if (bad) faults++;
    console.log(`${bad ? 'FAULT' : '     '} ${id.padEnd(20)} above ${String(r.above).padStart(3)}  below ${String(r.below).padStart(3)}  ${r.prev} | ${r.pic} | ${r.next}`);
  }
  console.log(`pictures ${pictures} of ${ids.length} routes; closer than ${MIN} px: ${faults}`);
  process.exit(faults ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
