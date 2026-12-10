// Finds visible text that runs over other visible text in a game screen's header (the title row: back link, title, Paytable,
// return line). The layout audit checks each element's own box, so two siblings that overlap each other passed it: Hat Check
// Boost at 320 px ran its two-line title under the Paytable link (set 1800). This check compares the text boxes of the leaf
// elements inside .game-head, and reports any two whose boxes share more than 16 square px (a nested pair does not count).
// Usage: node tools/ui/overlap.cjs [--widths 320,390] [--height 568] [--ids a,b] [--root .game-head|.stage] [--control]
// --control plants two overlapping labels in each route's header, and passes only if the check finds them (a check that sees overlaps).
// It exits 1 on any overlap, 2 when the --control check misses, and 0 otherwise.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTHS = arg('--widths', '320,390').split(',').map(Number);
const HEIGHT = Number(arg('--height', 568));
const ROOT_SEL = arg('--root', '.game-head');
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
const ALL_IDS = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
const ids = process.argv.includes('--ids')
  ? arg('--ids', '').split(',').map((s) => s.trim())
  : ALL_IDS;

// Page code: the header's visible text leaves, then every pair whose boxes overlap (not one inside the other).
const SCAN = `(() => {
  const head = document.querySelector(${JSON.stringify(ROOT_SEL)});
  if (!head) return { none: true, pairs: [] };
  const hidden = (e) => e.closest('[aria-hidden="true"]') || (e.classList && (e.classList.contains('sr') || e.classList.contains('sr-only')));
  const label = (e) => (String(e.getAttribute('class') || '').split(' ')[0] || e.tagName.toLowerCase()).slice(0, 24);
  const items = [];
  for (const e of head.querySelectorAll('*')) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own || hidden(e) || !e.getClientRects().length) continue;
    const r = e.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2) continue;
    items.push({ el: e, r, cls: label(e), text: own.slice(0, 24) });
  }
  const pairs = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 0 && h > 0 && w * h > 16) pairs.push({ a: a.text, b: b.text, ca: a.cls, cb: b.cls, area: Math.round(w * h) });
  }
  return { none: false, pairs };
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const jobs = [];
  for (const w of WIDTHS) for (const id of ids) jobs.push({ w, id });
  const rows = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const { w, id } = jobs[next++];
      const ctx = await b.newContext({ viewport: { width: w, height: HEIGHT } });
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(900);
      if (process.argv.includes('--control')) await pg.evaluate((sel) => {
        const h = document.querySelector(sel); if (!h) return;
        for (const t of ['Control A', 'Control B']) { const d = document.createElement('span'); d.textContent = t; d.style.cssText = 'position:absolute;top:0;left:0;background:#000;color:#fff;font:14px sans-serif;z-index:99999'; h.style.position = 'relative'; h.appendChild(d); }
      }, ROOT_SEL);
      const res = await pg.evaluate(SCAN);
      rows.push({ w, id, res });
      await ctx.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  if (process.argv.includes('--control')) {
    const found = rows.filter((r) => r.res.pairs.some((p) => p.a.startsWith('Control') || p.b.startsWith('Control'))).length;
    console.log(`control: the planted overlap was found on ${found} of ${rows.length} screens`);
    process.exit(found === rows.length ? 0 : 2);
  }
  const checked = rows.filter((r) => !r.res.none).length;
  const bad = rows.filter((r) => r.res.pairs.length);
  for (const r of bad) for (const p of r.res.pairs) console.log(`OVERLAP ${r.id.padEnd(18)} at ${r.w}: ${p.ca} "${p.a}" over ${p.cb} "${p.b}" (${p.area} px²)`);
  console.log(`overlap in ${ROOT_SEL} at ${WIDTHS.join(',')} px: ${bad.length} of ${rows.length} screens with an overlap; ${checked} of ${rows.length} screens have that element and were checked`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
