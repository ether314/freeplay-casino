// node tools/ui/two-pill-survey.cjs [--width=390]
//
// Measures the odds rows (.ck-pays) under a stage on every route at a phone width. A row set that reads "1+1" is two pills
// stacked, one per row, with nothing beside them: the layout audit's widow rule starts at three picks, so it does not count
// it. A row set whose last row holds one pill under two or more rows (2+1, 2+2+1) is the case the .ck-pays grid rule
// (css/app.css, at 480 px and below, UI-L0A-1) spans full width for three or more pills, so it is listed as spanned.
// It is a measurement: it prints the counts and the ids of the stacked and the spanned routes, and exits 0.
//
// Route ids come from `audit.cjs list`. Four pages run at once.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf',
};
const widthArg = process.argv.find((a) => a.startsWith('--width='));
const WIDTH = widthArg ? Number(widthArg.split('=')[1]) : 390;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

const ids = execFileSync(process.execPath, [path.join(ROOT, 'tools/ui/audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter((s) => /^[a-z0-9-]+$/i.test(s));

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const results = [];
  let next = 0;
  const worker = async () => {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: Math.round(WIDTH * 2.16) } });
    while (next < ids.length) {
      const id = ids[next++];
      try {
        await page.goto(base + '#/' + id, { waitUntil: 'load' });
        await page.waitForTimeout(400);
        const rows = await page.evaluate(() => {
          const out = [];
          for (const box of document.querySelectorAll('.game .ck-pays')) {
            const rs = [];
            for (const p of box.querySelectorAll(':scope > .ck-pay')) {
              const b = p.getBoundingClientRect();
              if (b.width === 0) continue;
              const cy = (b.top + b.bottom) / 2;
              const row = rs.find((r) => Math.abs(r.cy - cy) < b.height / 2);
              if (row) row.n++;
              else rs.push({ cy, n: 1 });
            }
            out.push(rs.sort((a, b) => a.cy - b.cy).map((r) => r.n).join('+'));
          }
          return out;
        });
        results.push({ id, rows });
      } catch (e) {
        results.push({ id, error: String(e.message).split('\n')[0].slice(0, 100) });
      }
    }
    await page.close();
  };
  try {
    await Promise.all([worker(), worker(), worker(), worker()]);
  } finally {
    await browser.close();
    server.close();
  }

  const errors = results.filter((r) => r.error);
  const withRows = results.filter((r) => r.rows && r.rows.length);
  const stacked = [];
  const spanned = [];
  for (const r of withRows) {
    for (const p of r.rows) {
      const parts = p.split('+').map(Number);
      if (p === '1+1') stacked.push(r.id);
      else if (parts.length >= 2 && parts[parts.length - 1] === 1) spanned.push(r.id);
    }
  }
  const uniqStacked = [...new Set(stacked)];
  const uniqSpanned = [...new Set(spanned)];
  console.log(`TWO-PILL SURVEY at ${WIDTH} px: routes ${results.length}, with an odds row ${withRows.length}, page errors ${errors.length}`);
  console.log(`stacked two-pill rows (1+1): ${uniqStacked.length} routes`);
  console.log(`  ${uniqStacked.join(' ') || 'none'}`);
  console.log(`last row alone under 3+ pills (spanned by the .ck-pays grid rule): ${uniqSpanned.length} routes`);
  console.log(`  ${uniqSpanned.join(' ') || 'none'}`);
  for (const e of errors.slice(0, 5)) console.log(`error ${e.id}: ${e.error}`);
})().catch((e) => { console.error(e); process.exit(1); });
