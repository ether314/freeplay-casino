// Checks that every stat label (the dice, mini-game, game HUD and arcade stat boxes) stays on one line and inside its stat cell at
// a narrow phone width, on every route. This covers the bug class stat-label-wraps-at-narrow-width: a fixed-width stat cell is too
// small for a label at readable type, so the label wraps and its value drops below its neighbours (REVIEW.md:123; the dice fixes in
// PR 107 and PR 110). A label counts as one line when its text boxes share one line top (a line is a cluster of rect tops, with tops
// closer than half a line taken as one line). A label is also reported when its text is wider than the cell's content box.
// Exits 1 on any finding, 2 on a crash. Only labels that are shown are measured; a hidden wide or narrow span is skipped.
// Usage: node tools/ui/stat-label-lines.cjs [--ids a,b] [--width N] [--height N] [--report FILE]
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
// Open findings on base, printed on every run as KNOWN and never counted as a failure. Each names the route and the label text, so a
// new wrap on any other route, or a different label on these routes, still fails. Remove an entry when its label is fixed.
// twodice and twodiceboost: "PAYS ON A WIN (FOR A ₿1 STAKE)" wraps to two lines at 320 px (found on base by this check; no item yet).
const KNOWN_WRAPS = [
  { id: 'twodice', text: 'PAYS ON A WIN (FOR A ₿1 STAKE)' },
  { id: 'twodiceboost', text: 'PAYS ON A WIN (FOR A ₿1 STAKE)' },
];
const isKnown = (id, text) => KNOWN_WRAPS.some((k) => k.id === id && k.text === text);
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 320)), HEIGHT = Number(arg('--height', 568));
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
let ids = ['lobby', ...execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean)];
for (const extra of ['progress', 'arcade', 'play-money']) if (!ids.includes(extra)) ids.push(extra);
if (arg('--ids', null)) { const want = new Set(arg('--ids', null).split(',')); ids = ids.filter((id) => want.has(id)); }

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  const rows = [];
  const known = [];
  let measured = 0;
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(700);
    const found = await pg.evaluate(() => {
      const out = [];
      const labels = [...document.querySelectorAll('.dice-stat .label, .gs-stat .label, .mg-stat > span:first-child')]
        .filter((e) => e.offsetParent !== null && e.textContent.trim() !== '');
      for (const label of labels) {
        const st = label.closest('.dice-stat, .gs-stat, .mg-stat') || label.parentElement;
        const r = document.createRange();
        r.selectNodeContents(label);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0);
        if (!rects.length) continue;
        const lineH = parseFloat(getComputedStyle(label).lineHeight) || parseFloat(getComputedStyle(label).fontSize) * 1.2 || 14;
        const tops = rects.map((x) => x.top).sort((a, b) => a - b);
        let lines = 0; let last = -Infinity;
        for (const t of tops) if (t - last > lineH / 2) { lines++; last = t; }
        const cs = getComputedStyle(st);
        const box = st.getBoundingClientRect();
        const inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
        const textW = r.getBoundingClientRect().width;
        out.push({ text: label.textContent.trim().slice(0, 40), lines, textW: Math.round(textW * 10) / 10, inner: Math.round(inner * 10) / 10 });
      }
      return out;
    });
    measured += found.length;
    for (const x of found) {
      if (x.lines > 1 && isKnown(id, x.text)) { known.push(`KNOWN    ${id.padEnd(20)} "${x.text}" is ${x.lines} lines at ${WIDTH} px (open finding, see KNOWN_WRAPS)`); continue; }
      if (x.lines > 1) rows.push(`WRAP     ${id.padEnd(20)} "${x.text}" is ${x.lines} lines at ${WIDTH} px`);
      if (x.textW > x.inner) rows.push(`OVERFLOW ${id.padEnd(20)} "${x.text}" text ${x.textW} px, cell ${x.inner} px at ${WIDTH} px`);
    }
  }
  await b.close();
  srv.close();
  const tail = known.length ? '\n' + known.join('\n') : '';
  const report = rows.length
    ? rows.join('\n') + tail + `\nSTAT-LABEL-LINES: ${rows.length} finding(s) over ${measured} stat labels on ${ids.length} routes at ${WIDTH} by ${HEIGHT} px`
    : `STAT-LABEL-LINES: clean (${measured} stat labels on ${ids.length} routes at ${WIDTH} by ${HEIGHT} px, each on one line and inside its cell, ${known.length} KNOWN)` + tail;
  console.log(report);
  if (arg('--report', null)) fs.writeFileSync(arg('--report', null), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
