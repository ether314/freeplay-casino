// Counts the lone cells on the last row of a number grid (a grid of 44 px cells that the game draws as one block: the
// Lucky Numbers board, `.lt-grid`). A grid whose last row holds one cell leaves that number alone, the same kind of
// widow the text checks count. At 320 to 390 px the board's column count changes with the width (css/app.css), so the
// check runs at each width and prints every row count.
// Usage: node tools/ui/grid-widows.cjs [--widths 320,360,390] [--ids lottery]
// Exits 1 on any lone cell that is not in KNOWN_WIDOWS. A known widow stays printed, with its reason, so it is not hidden.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTHS = String(arg('--widths', '320,360,390')).split(',').map(Number);
const IDS = arg('--ids', 'lottery').split(',').map((s) => s.trim()).filter(Boolean);

// Grids the check counts: the route id, the grid's selector, and a reason for each widow the lane has decided to keep.
const GRIDS = [{ id: 'lottery', selector: '.lt-grid .lt-num' }];
const KNOWN_WIDOWS = {
  'lottery@360': 'UI-W32 Vision 3 (2026-12-03): six columns at 360 px keep the 44 px cells; 49 numbers leave number 49 alone on the ninth row. Seven columns need 326 px of grid width, and a 360 px phone has 306 px.',
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
  let bad = 0;
  for (const g of GRIDS.filter((x) => IDS.includes(x.id))) {
    for (const w of WIDTHS) {
      const p = await b.newPage({ viewport: { width: w, height: 740 } });
      await p.goto(`http://localhost:${port}/#/${g.id}`, { waitUntil: 'load' });
      await p.waitForTimeout(700);
      const rows = await p.evaluate((sel) => {
        const cells = [...document.querySelectorAll(sel)].filter((c) => c.getBoundingClientRect().height > 0);
        const byRow = {};
        for (const c of cells) { const t = Math.round(c.getBoundingClientRect().top); byRow[t] = (byRow[t] || 0) + 1; }
        return Object.keys(byRow).sort((a, b) => a - b).map((k) => byRow[k]);
      }, g.selector);
      const last = rows.length ? rows[rows.length - 1] : 0;
      const key = `${g.id}@${w}`;
      const lone = rows.length > 1 && last === 1;
      console.log(`${key.padEnd(16)} rows ${rows.join(',')}  last row ${last}${lone ? '  LONE CELL' : ''}`);
      if (lone) {
        if (KNOWN_WIDOWS[key]) console.log(`  known: ${KNOWN_WIDOWS[key]}`);
        else { bad++; console.log('  NOT RECORDED: a lone cell on the last row (fix the grid or record it in KNOWN_WIDOWS with its reason)'); }
      }
      await p.close();
    }
  }
  await b.close();
  srv.close();
  console.log(bad ? `GRID WIDOWS: ${bad} not recorded` : 'GRID WIDOWS: clean (every lone cell is recorded)');
  process.exit(bad ? 1 : 0);
})();
