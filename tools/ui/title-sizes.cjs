// Counts the computed font size of each game screen's visible title (.game-head h1, not the visually
// hidden .sr heading; or an arcade mini-game's .mg-head h2) at 390 and 1280 px, on every route. The slot
// cabinets and the sins title themselves in an image or hidden text, so they are counted as untitled. At most two sizes per width are expected: the
// title size of the phone rule and of the desktop rule. Each size used by fewer routes than that, or
// any third size, is listed with its routes.
// Usage: node tools/ui/title-sizes.cjs
// Exits 1 when any width shows more than two sizes.
// set 1753: a route reading as untitled is measured again after one more wait before it is listed.
// set 1652: the wait after each route loads; 400 ms gave different untitled lists on two runs, so it is an option (--wait MS, default 1500; set 1752: 1000 ms left plinko untitled on a slow load)
const TITLE_WAIT_MS = Number(process.argv[process.argv.indexOf('--wait') + 1]) || 1500;
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
// --widths 1024,... replaces the default set (UI lane, C6): the tablet band is measured this way.
const widthArg = process.argv.indexOf('--widths');
const WIDTHS = widthArg > -1 ? process.argv[widthArg + 1].split(',').map(Number) : [320, 390, 1280];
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
  let exit = 0;
  for (const width of WIDTHS) {
    const rows = [];
    let next = 0;
    async function worker() {
      const pg = await b.newPage({ viewport: { width, height: 844 } });
      while (next < ids.length) {
        const id = ids[next++];
        await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
        await pg.waitForTimeout(TITLE_WAIT_MS);
        const measure = () => pg.evaluate(() => {
          // the classic game header's title, or an arcade mini-game's title (its own frame's h2)
          const h = [...document.querySelectorAll('.game-head h1:not(.sr), .mg-head h2')].find((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0);
          if (h) return { size: getComputedStyle(h).fontSize, kind: 'text' };
          // set 1648: a route whose title is a picture (the slot family's logo) keeps a screen-reader heading (h1.sr); it is counted as a picture, not as missing
          const sr = document.querySelector('.game-head h1.sr');
          return { size: null, kind: sr ? 'picture' : 'none' };
        });
        let size = await measure();
        // set 1753: a route that reads as "none" gets one more wait and a second measurement, so a slow load is not listed as untitled (the list moved between runs)
        if (size.kind === 'none') { await pg.waitForTimeout(TITLE_WAIT_MS); size = await measure(); }
        rows.push({ id, size: size.size, kind: size.kind });
      }
      await pg.close();
    }
    await Promise.all([1, 2, 3, 4, 5, 6].map(worker));

    const bySize = new Map();
    for (const { id, size } of rows) {
      if (size === null) continue;
      if (!bySize.has(size)) bySize.set(size, []);
      bySize.get(size).push(id);
    }
    const sizes = [...bySize.entries()].sort((a, b2) => b2[1].length - a[1].length);
    console.log(`width ${width}: ${rows.length} routes, ${rows.filter((r) => r.size === null).length} without a visible title; ${sizes.length} sizes: ${sizes.map(([s, ids2]) => `${s} (${ids2.length})`).join(', ')}`);
    const untitled = rows.filter((r) => r.size === null).map((r) => r.id);
    const pictures = rows.filter((r) => r.kind === 'picture').map((r) => r.id);
    if (pictures.length) console.log(`  title is a picture (screen-reader heading only) on ${pictures.length}: ${pictures.join(', ')}`);
    const none = untitled.filter((id) => !pictures.includes(id));
    if (none.length) console.log(`  no visible title or heading on ${none.length}: ${none.join(', ')}`);
    if (sizes.length > 2) {
      exit = 1;
      for (const [s, ids2] of sizes.slice(2)) console.log(`  OUTLIER ${s} on ${ids2.join(', ')}`);
    }
  }
  await b.close();
  srv.close();
  process.exit(exit);
})().catch((e) => { console.error(e); process.exit(2); });
