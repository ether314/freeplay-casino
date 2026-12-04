// Checks that each game screen names itself as its lobby tile does: the screen's heading (.game-head h1,
// including its visually hidden one, or an arcade frame's h2) and the title of its Paytable dialog must
// contain the tile's name, ignoring case, spaces and punctuation. A screen whose heading or Paytable
// title names something else is printed as a MISMATCH.
// Usage: node tools/ui/name-check.cjs
// Exits 1 on any mismatch. A fix is a copy change in the game's file (its heading, or the machine's
// name passed to its mount), named in the commit.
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
  await lp.waitForTimeout(500);
  let tiles = await lp.evaluate(() => [...document.querySelectorAll('.tile')].map((t) => ({
    id: (t.getAttribute('href') || '').replace(/^#\//, ''),
    name: (t.querySelector('.tile-title') || {}).textContent ? t.querySelector('.tile-title').textContent.trim() : '',
  })));
  await lp.close();
  // --ids a,b checks only those tiles (route ids, as the lobby's tile links name them); without it, every tile
  if (process.argv.includes('--ids')) {
    const want = new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((s) => s.trim()));
    tiles = tiles.filter((t) => want.has(t.id));
  }

  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    while (next < tiles.length) {
      const t = tiles[next++];
      await pg.goto(`http://localhost:${port}/#/${t.id}`, { waitUntil: 'load' });
      // a heading can render after load: wait (up to 3 s) for it, then read it; a fixed wait read some of them too early
      await pg.waitForFunction(() => !!(document.querySelector('.game-head h1') || document.querySelector('.mg-head h2')), null, { timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(150);
      const heading = await pg.evaluate(() => {
        const h = document.querySelector('.game-head h1') || document.querySelector('.mg-head h2');
        return h ? h.textContent.trim() : null;
      });
      const hasPaytable = await pg.evaluate(() => !!([...document.querySelectorAll('button, a')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === 'paytable')));
      let paytable = null;
      if (hasPaytable) {
        await pg.evaluate(() => [...document.querySelectorAll('button, a')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === 'paytable').click());
        await pg.waitForTimeout(300);
        paytable = await pg.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return d ? d.getAttribute('aria-label') : null; });
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(120);
      }
      rows.push({ ...t, heading, paytable });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  // a name matches when one contains the other after normalising: "Gem Rush 3D" and "Gem Rush 3D paytable" agree
  const agrees = (name, text) => { const a = norm(name), c = norm(text); return a !== '' && c !== '' && (c.includes(a) || a.includes(c)); };
  let checked = 0, mismatches = 0, noHeading = 0, exact = 0, contained = 0;
  for (const r of rows) {
    if (r.heading === null) { noHeading++; console.log(`NO HEADING ${r.id}`); continue; }
    checked++;
    if (!agrees(r.name, r.heading)) { mismatches++; console.log(`MISMATCH ${r.id.padEnd(20)} tile "${r.name}"  heading "${r.heading}"`); }
    else if (norm(r.name) === norm(r.heading)) exact++;
    else { contained++; console.log(`CONTAINED ${r.id.padEnd(18)} tile "${r.name}"  heading "${r.heading}"`); }
    if (r.paytable !== null && !agrees(r.name, r.paytable)) { mismatches++; console.log(`MISMATCH ${r.id.padEnd(20)} tile "${r.name}"  paytable "${r.paytable}"`); }
  }
  console.log(`tiles ${tiles.length}; headings compared ${checked} (${exact} exact, ${contained} by containment); without a heading ${noHeading}; mismatches ${mismatches}`);

  // Page routes (the arcade and the progress page) have no lobby tile, so they are checked against their own route name:
  // the page's h2 must name the page (UI-W90). Runs only when no --ids list was given, or when it names one of them.
  const PAGE_ROUTES = ['arcade', 'progress'];
  const PAGE_NAMES = { progress: 'Your numbers', arcade: 'Arcade' }; // UI-W429-5: the name the app shows for each page (the tab title and the header button)
  const wantPages = !process.argv.includes('--ids') || PAGE_ROUTES.some((id) => process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim()).includes(id));
  if (wantPages) {
    const pb = await chromium.launch();
    const pp = await pb.newPage({ viewport: { width: 390, height: 844 } });
    for (const id of PAGE_ROUTES) {
      await pp.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pp.waitForFunction(() => !!document.querySelector('.pg-head :is(h1, h2)'), null, { timeout: 3000 }).catch(() => {});
      await pp.waitForTimeout(150);
      const h = await pp.evaluate(() => { const e = document.querySelector('.pg-head :is(h1, h2)'); return e ? e.textContent.trim() : null; });
      if (h === null) { mismatches++; console.log(`MISMATCH ${id.padEnd(20)} page has no .pg-head title`); continue; }
      if (!agrees(PAGE_NAMES[id] || id, h)) { mismatches++; console.log(`MISMATCH ${id.padEnd(20)} route name "${id}"  page heading "${h}"`); }
      else console.log(`PAGE ${id.padEnd(20)} page heading "${h}" names the route`);
    }
    await pb.close();
  }
  srv.close();
  process.exit(mismatches ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
