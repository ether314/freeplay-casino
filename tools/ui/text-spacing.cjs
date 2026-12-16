// WCAG 1.4.12 text spacing: on the lobby and every game screen at 390 px, applies line-height 1.5, letter-spacing 0.12em,
// word-spacing 0.16em and paragraph spacing 2em, then lists any visible text that is clipped by its box (a hidden or
// clipped overflow with more content than its box) or that runs past the screen's right edge.
// Usage: node tools/ui/text-spacing.cjs [--ids a,b] [--report FILE]     It exits 1 when any row is listed.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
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
ids = ['lobby', ...ids];
if (arg('--ids')) { const want = new Set(arg('--ids').split(',')); ids = ids.filter((id) => want.has(id)); }

const SPACING = `*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}p{margin-bottom:2em !important}`;
const FIND = `(() => {
  const out = [];
  const vis = (e) => e.offsetParent !== null;
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('[aria-hidden="true"]') || e.closest('.sr, .sr-only') || !vis(e)) continue; // sr-only text is clipped on purpose (UI-1858-1)
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(e);
    // Clipped means the element's own text runs outside its box. scrollHeight is not used: an absolutely
    // positioned decoration (a sheen or glow) can make a box scroll without any text being cut (UI-V27-1).
    const range = document.createRange();
    for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) range.selectNode(n);
    const tr = range.getBoundingClientRect(), br = e.getBoundingClientRect();
    const hiddenByDesign = br.width <= 1 && br.height <= 1; // the visually-hidden pattern (1 px box, clip: rect(0 0 0 0)) is clipped on purpose, as the bet label at 340-375 px is (css/app.css UI-1181)
    const clipped = !hiddenByDesign && /hidden|clip/.test(cs.overflowY + cs.overflowX) && tr.width > 0 && (tr.top < br.top - 2 || tr.bottom > br.bottom + 2 || tr.left < br.left - 2 || tr.right > br.right + 2);
    const r = e.getBoundingClientRect();
    // A card in a horizontal scroller (the lobby shelves) sits past the window's edge until scrolled to, so it is not past the edge.
    let inScroller = false;
    for (let p = e.parentElement; p && !inScroller; p = p.parentElement) { const ps = getComputedStyle(p); if (/auto|scroll/.test(ps.overflowX) && p.scrollWidth > p.clientWidth + 1) inScroller = true; }
    const past = !inScroller && r.width > 0 && r.right > window.innerWidth + 1;
    if (clipped || past) out.push({ tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0].slice(0, 30), why: clipped ? 'clipped' : 'past the edge', text: [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').slice(0, 24) });
  }
  return out;
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: Number((process.argv.indexOf('--width') > -1 && process.argv[process.argv.indexOf('--width') + 1]) || 390), height: Number((process.argv.indexOf('--height') > -1 && process.argv[process.argv.indexOf('--height') + 1]) || 844) } });
  const rows = [];
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(300);
    await pg.addStyleTag({ content: SPACING });
    await pg.waitForTimeout(150);
    for (const r of await pg.evaluate(FIND)) rows.push(`ROW ${id.padEnd(20)} <${r.tag}.${r.cls}> ${r.why} ${JSON.stringify(r.text)}`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `TEXT-SPACING: clean (${ids.length} routes at ${process.argv.indexOf('--width') > -1 ? process.argv[process.argv.indexOf('--width') + 1] : 390} px with WCAG 1.4.12 spacing: no clipped or overflowing text)`;
  console.log(report);
  if (arg('--report')) fs.writeFileSync(arg('--report'), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
