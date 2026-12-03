// Checks the browser tab title on every route: document.title must contain the lobby tile's name (ignoring case,
// spaces and punctuation), as "<name> · Freeplay" does. The lobby's title is "Freeplay". A route whose title names
// something else is printed as a MISMATCH.
// Usage: node tools/ui/title-check.cjs
// Exits 1 on any mismatch. A fix belongs where the router sets the title (js/main.js, route()).
const http = require('http'), fs = require('fs'), path = require('path');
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
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const lp = await b.newPage({ viewport: { width: 390, height: 844 } });
  await lp.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await lp.waitForTimeout(400);
  const lobbyTitle = await lp.title();
  let tiles = await lp.evaluate(() => [...document.querySelectorAll('.tile')].map((t) => ({
    id: (t.getAttribute('href') || '').replace(/^#\//, ''),
    name: t.querySelector('.tile-title') ? t.querySelector('.tile-title').textContent.trim() : '',
  })));
  // --ids a,b checks only those tiles (route ids); without it, every tile
  if (process.argv.includes('--ids')) { const want = new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim())); tiles = tiles.filter((t) => want.has(t.id)); }
  await lp.close();

  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    while (next < tiles.length) {
      const t = tiles[next++];
      await pg.goto(`http://localhost:${port}/#/${t.id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(250);
      rows.push({ ...t, title: await pg.title() });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let mismatches = 0;
  for (const r of rows) {
    if (!norm(r.title).includes(norm(r.name))) { mismatches++; console.log(`MISMATCH ${r.id.padEnd(20)} tile "${r.name}"  title "${r.title}"`); }
  }
  console.log(`lobby title "${lobbyTitle}"; game routes ${rows.length}; titles naming the game ${rows.length - mismatches}; mismatches ${mismatches}`);
  process.exit(mismatches ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
