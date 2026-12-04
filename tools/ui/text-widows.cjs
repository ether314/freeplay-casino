// Counts the one-word last lines (widows) in the text of each route at 390 and 1280 px, and of the titles at 320 px:
// the paragraphs and hints of a screen (outside any dialog), the lobby's tile blurbs and titles, and the game and
// arcade titles. A paragraph with two or more lines whose last line holds one word is printed. The lines are read
// from the positions of its words (Range.getClientRects), as in dialog-widows.cjs.
// Usage: node tools/ui/text-widows.cjs
// Exits 1 when any widow is found.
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
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// --ids a,b limits the routes (route ids as audit.cjs lists them); without it, every route
const idsFilter = process.argv.includes('--ids') ? new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim())) : null;
if (idsFilter) ids = [...idsFilter].map((x) => (x === 'lobby' ? '' : x)); // the named routes, page routes included
if (!idsFilter) for (const extra of ['progress', 'arcade', 'play-money']) if (!ids.includes(extra)) ids.push(extra); // UI-W429-4: these pages are not in audit.cjs list
// --widths 1024 (a comma list) replaces the default set with routes at those widths, for the tablet band (UI lane, U2).
const widthArg = process.argv.indexOf('--widths');
const JOBS = widthArg > -1
  ? process.argv[widthArg + 1].split(',').map((w) => ({ w: Number(w), routes: true }))
  : [{ w: 390, routes: true }, { w: 1280, routes: true }, { w: 320, routes: true, titles: true }];

// Page code: the widows in the screen's own text (not a dialog).
const WIDOWS = `(() => {
  const root = document.querySelector('main') || document.body;
  const out = [];
  let paragraphs = 0;
  for (const p of root.querySelectorAll('p, .hint, .honest, .muted, .tile-blurb, .tile-title, .game-head h1, .mg-head h2, .mg-rules, .rl-msg, .pm-status, .pm-note, .lp-status, .hs-status, .ge-status, .gd-status')) {
    if (p.closest('[role="dialog"]')) continue;
    const tops = [];
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const re = /\\S+/g;
      let m;
      while ((m = re.exec(node.data))) {
        const rg = document.createRange();
        rg.setStart(node, m.index);
        rg.setEnd(node, m.index + m[0].length);
        const rect = rg.getClientRects()[0];
        if (rect) tops.push(Math.round(rect.top));
      }
    }
    if (tops.length === 0) continue;
    paragraphs++;
    // a widow: a short last line (one word) after a line of two or more words; a title that breaks one word
    // to a line ("European" / "Roulette") is a deliberate break, not a widow
    const byLine = {};
    for (const t of tops) byLine[t] = (byLine[t] || 0) + 1;
    const lineTops = Object.keys(byLine).map(Number).sort((a, b) => a - b);
    if (lineTops.length < 2) continue;
    const lastCount = byLine[lineTops[lineTops.length - 1]];
    const prevCount = byLine[lineTops[lineTops.length - 2]];
    if (lastCount === 1 && prevCount >= 2) out.push(p.textContent.trim().slice(0, 70));
  }
  return { paragraphs, widows: out };
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  let widows = 0, paragraphs = 0;
  for (const job of JOBS) {
    const targets = [''].concat(ids);
    const rows = [];
    let next = 0;
    async function worker() {
      const pg = await b.newPage({ viewport: { width: job.w, height: Number((process.argv.indexOf('--height') > -1 && process.argv[process.argv.indexOf('--height') + 1]) || 844) } });
      while (next < targets.length) {
        const id = targets[next++];
        await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
        await pg.waitForTimeout(400);
        const res = await pg.evaluate(WIDOWS);
        if (res) rows.push({ id: id || 'lobby', ...res });
      }
      await pg.close();
    }
    await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
    rows.sort((x, y) => (x.id < y.id ? -1 : 1));
    for (const r of rows) {
      paragraphs += r.paragraphs;
      for (const w of r.widows) { widows++; console.log(`WIDOW ${String(job.w).padEnd(5)} ${r.id.padEnd(20)} ${JSON.stringify(w)}`); }
    }
    console.log(`at ${job.w} px: text measured on ${rows.length} screens and the lobby`);
  }
  await b.close();
  srv.close();
  console.log(`paragraphs and titles measured ${paragraphs}; one-word last lines ${widows}`);
  process.exit(widows ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
