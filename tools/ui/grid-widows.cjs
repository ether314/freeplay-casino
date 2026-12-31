// Counts the lone cells on the last row of a number grid (a grid of 44 px cells that the game draws as one block: the
// Lucky Numbers board, `.lt-grid`). A grid whose last row holds one cell leaves that number alone, the same kind of
// widow the text checks count. At 320 to 390 px the board's column count changes with the width (css/app.css), so the
// check runs at each width and prints every row count.
// Usage: node tools/ui/grid-widows.cjs [--widths 320,360,390] [--ids lottery]
// Exits 1 on any lone cell that is not in KNOWN_WIDOWS. A known widow stays printed, with its reason, so it is not hidden.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTHS = String(arg('--widths', '320,360,390')).split(',').map(Number);
const HEIGHT = Number(arg('--height', 740));
const IDS = arg('--ids', 'lottery').split(',').map((s) => s.trim()).filter(Boolean);

// Grids the check counts: the route id, the grid's selector, and a reason for each widow the lane has decided to keep.
const GRIDS = [
  { id: 'lottery', selector: '.lt-grid .lt-num' },
  { id: 'lobby', route: '', selector: '.tiles > a.tile' }, // the lobby's tile grid (UI-W37 item 2)
];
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
  const b = await chromium.launch({ ...chromiumOptions({ headlessShell: true, legacyExe: process.env.CHROMIUM }), args: ['--no-sandbox'] });
  let bad = 0;
  for (const g of GRIDS.filter((x) => IDS.includes(x.id))) {
    for (const w of WIDTHS) {
      const p = await b.newPage({ viewport: { width: w, height: HEIGHT } });
      await p.goto(`http://localhost:${port}/#/${g.route !== undefined ? g.route : g.id}`, { waitUntil: 'load' });
      await p.waitForTimeout(700);
      const rows = await p.evaluate((sel) => {
        const cells = [...document.querySelectorAll(sel)].filter((c) => c.getBoundingClientRect().height > 0);
        const byRow = {};
        for (const c of cells) { const t = Math.round(c.getBoundingClientRect().top); byRow[t] = (byRow[t] || 0) + 1; }
        const lefts = cells.map((c) => c.getBoundingClientRect().left);
        const minLeft = Math.min(...lefts);
        const lastRow = Math.max(...cells.map((c) => Math.round(c.getBoundingClientRect().top)));
        const lastCell = cells.filter((c) => Math.round(c.getBoundingClientRect().top) === lastRow);
        const lastLeft = lastCell.length ? lastCell[0].getBoundingClientRect().left : 0;
        return { rows: Object.keys(byRow).sort((a, b) => a - b).map((k) => byRow[k]), centred: lastCell.length === 1 && Math.abs(lastLeft - minLeft) > 2 };
      }, g.selector);
      const counts = rows.rows;
      const last = counts.length ? counts[counts.length - 1] : 0;
      const key = `${g.id}@${w}`;
      // a one-column grid (every row holds one cell) has no widow: only a grid with two or more columns can leave a lone cell
      // a lone last cell aligned to the first column is a widow; one centred by its grid rule (css/app.css) is not
      const lone = counts.length > 1 && last === 1 && Math.max(...counts) > 1 && !rows.centred;
      console.log(`${key.padEnd(16)} rows ${counts.join(',')}  last row ${last}${lone ? '  LONE CELL' : ''}${lone && rows.centred ? ' (centred in its grid: not a widow)' : ''}`);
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
