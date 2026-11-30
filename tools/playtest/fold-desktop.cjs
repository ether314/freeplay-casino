// Where a game screen's main action button sits below the fold on a desktop window (art lane, round one hundred and twenty-four).
// tools/ui/fold-check.cjs measures the phone (390 by 844 px) only. This opens every route at a desktop size and prints each route whose main
// action button ends below the window's bottom edge, and each route with no action button it recognises, so no screen is silently skipped.
//
// Usage: node tools/playtest/fold-desktop.cjs [--width 1280] [--height 800]    (from the repo root; a measurement: exits 0, prints the list)
// The action words are the fold check's, plus the labels the newer screens use (Drop a coin, Drop a ball, Launch, Shoot, Race, Sweep, Cash out).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const arg = (name, dflt) => (process.argv.includes(name) ? Number(process.argv[process.argv.indexOf(name) + 1]) : dflt);
const W = arg('--width', 1280), H = arg('--height', 800);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
const ids = execFileSync(process.execPath, [path.join(ROOT, 'tools/ui/audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);

const MEASURE = `(() => {
  const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  const ACTIONS = ['roll', 'spin', 'deal', 'draw', 'flip', 'play', 'walk', 'pick', 'start', 'bet', 'drop a coin', 'drop a ball', 'launch', 'shoot', 'race', 'sweep', 'cash out'];
  const btn = [...document.querySelectorAll('button')].find((e) => vis(e) && ACTIONS.some((a) => e.textContent.trim().toLowerCase().startsWith(a)));
  return btn ? { label: btn.textContent.trim().slice(0, 24), bottom: Math.round(btn.getBoundingClientRect().bottom) } : null;
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: W, height: H } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      rows.push({ id, r: await pg.evaluate(MEASURE) });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let folds = 0, withButton = 0;
  const skipped = [];
  for (const { id, r } of rows) {
    if (!r) { skipped.push(id); continue; }
    withButton++;
    if (r.bottom > H) { folds++; console.log(`FOLD ${id.padEnd(22)} ${r.label.padEnd(24)} bottom ${r.bottom} px (window ${H})`); }
  }
  console.log(`\n${W} by ${H} px: ${rows.length} routes; ${withButton} with a recognised action button; ${folds} with it below the fold.`);
  console.log(`no recognised action button (${skipped.length}): ${skipped.join(', ')}`);
  process.exit(0);
})().catch((e) => { console.error('failed:', e.message); process.exit(1); });
