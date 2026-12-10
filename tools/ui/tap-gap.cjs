// Counts the pairs of small tap targets that sit closer than 8 px apart without touching, on every route at 390 px.
// A target is a visible element whose computed cursor is pointer (a control the page marks as clickable), and it is
// small when its shorter side is under 44 px. Two targets that overlap are left to overlap-check; this tool reports the
// gaps, because a finger lands on the wrong control when two small targets sit a few pixels apart (WCAG 2.5.8 sets 24 px
// as the minimum spacing; the lane's goal is 8 px, a stricter bar for a phone held in one hand).
// Usage: node tools/ui/tap-gap.cjs [--width N] [--height N] [--gap 8] [--ids a,b] [--list]
// A measurement: it exits 0 and prints the count. The lane's own controls are fixed in css/app.css; other files go to their lane.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 390));
const HEIGHT = Number(arg('--height', 844));
const GAP = Number(arg('--gap', 8));
const SMALL = Number(arg('--small', 44)); // a target is small when its shorter side is under this; --small 9999 measures every control (a check that the tool sees pairs)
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
ALL_IDS.unshift('');
const ids = process.argv.includes('--ids')
  ? arg('--ids', '').split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim()))
  : ALL_IDS;

// Page code: the small pointer targets with their boxes, then the pairs that are closer than GAP without touching.
const PAIRS = `((gap, small) => {
  const label = (e) => (String(e.getAttribute('class') || '').split(' ')[0] || e.tagName.toLowerCase()).slice(0, 30);
  const hidden = (e) => e.closest('[aria-hidden="true"]') || (e.classList && e.classList.contains('sr'));
  const seen = new Set();
  const boxes = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e instanceof SVGElement) continue;
    if (e.offsetParent === null || hidden(e)) continue;
    if (getComputedStyle(e).cursor !== 'pointer') continue;
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (Math.min(r.width, r.height) >= ${SMALL}) continue;
    if (r.bottom < 0 || r.top > innerHeight * 3) continue;
    // a control is an element a person can press: a native control, a link, anything with a role or tabindex, or a click handler.
    // Text inside a clickable card (a tile's title, a zone's odds) inherits the pointer cursor, so it is not a target of its own.
    if (!e.matches('button,a[href],input,select,textarea,label,summary,[role],[tabindex],[onclick]')) continue;
    boxes.push({ e, l: r.left, t: r.top, r: r.right, b: r.bottom, name: label(e) + (e.textContent.trim() ? ' "' + e.textContent.trim().slice(0, 18) + '"' : '') });
  }
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const dx = Math.max(0, a.l - b.r, b.l - a.r);
    const dy = Math.max(0, a.t - b.b, b.t - a.b);
    if (dx === 0 && dy === 0) continue; // touching or overlapping: overlap-check's job
    const d = Math.hypot(dx, dy);
    if (d < gap) {
      const key = [a.name, b.name].sort().join(' | ');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ a: a.name, b: b.name, gap: Math.round(d * 10) / 10, y: Math.round(Math.min(a.t, b.t)) });
    }
  }
  return out;
})(${GAP}, ${SMALL})`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    while (next < ids.length) {
      const id = ids[next++];
      const ctx = await b.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      // the same settle wait as small-text: the 3D pictures and the roulette wheel swap in after load
      await pg.waitForTimeout(1200);
      rows.push({ id, pairs: await pg.evaluate(PAIRS) });
      await ctx.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  const hit = rows.filter((r) => r.pairs.length);
  const total = hit.reduce((n, r) => n + r.pairs.length, 0);
  if (process.argv.includes('--list')) {
    for (const r of hit) for (const p of r.pairs) console.log(`LIST ${(r.id || 'lobby').padEnd(20)} y${String(p.y).padStart(5)}  ${p.gap}px  ${p.a}  <->  ${p.b}`);
  }
  console.log(`tap-target pairs closer than ${GAP}px (not touching) at ${WIDTH} by ${HEIGHT}: ${total} across ${hit.length} of ${ids.length} routes`);
  console.log('routes with the most: ' + hit.sort((a, b2) => b2.pairs.length - a.pairs.length).slice(0, 8).map((r) => `${r.id || 'lobby'} (${r.pairs.length})`).join(', '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
