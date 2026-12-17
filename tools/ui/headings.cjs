// Checks the screen's title heading (a visually hidden h1.sr counts: a screen reader reads it) on the lobby and every game screen at 390 px. A screen has one visible h1; a mini-game
// with no h1 has exactly one visible h2 instead. A route with neither (a cabinet plaque that is not a heading) is listed as ROW.
// Usage: node tools/ui/headings.cjs [--ids a,b] [--report FILE]    It exits 1 when any row is listed.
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
for (const extra of ['progress', 'arcade', 'play-money']) if (!ids.includes(extra)) ids.push(extra); // UI-W429-1: these pages are not in audit.cjs list
if (arg('--ids')) { const want = new Set(arg('--ids').split(',')); ids = ids.filter((id) => want.has(id)); }

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: Number(arg('--width') || 390), height: Number(arg('--height') || 844) } }); // the fifty-second set: --width and --height
  const rows = [];
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    // a title can fade in after load: wait (up to 3 s) for a visible heading, then measure; a fixed wait read it too early
    await pg.waitForFunction(() => [...document.querySelectorAll('h1, h2, [role="heading"]')].some((e) => !e.closest('[aria-hidden="true"]') && (e.offsetParent !== null || e.classList.contains('sr'))), null, { timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(150);
    // --control (UI-W428-2): add a visible h6 after the page's last heading, so the level check must report a skip here
    if (process.argv.includes('--control') && id === ids[0]) await pg.evaluate(() => { const h = document.createElement('h6'); h.textContent = 'control'; document.body.appendChild(h); });
    // UI-W428-2: the visible heading levels in document order; a level more than one below the one before is a skipped level
    const levels = await pg.evaluate(() => [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')]
      .filter((e) => !e.closest('[aria-hidden="true"]') && (e.offsetParent !== null || e.classList.contains('sr')))
      .map((e) => (/^H[1-6]$/.test(e.tagName) ? Number(e.tagName[1]) : Number(e.getAttribute('aria-level')) || 2)));
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) { rows.push(`SKIP ${id.padEnd(20)} heading ${levels[i - 1]} is followed by heading ${levels[i]}`); break; }
    }
    const [h1, h2] = await pg.evaluate(() => { const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => !e.closest('[aria-hidden="true"]') && (e.offsetParent !== null || e.classList.contains('sr'))).length; return [vis('h1, [role="heading"][aria-level="1"]'), vis('h2, [role="heading"][aria-level="2"]')]; });
    if (!(h1 === 1 || (h1 === 0 && h2 === 1))) rows.push(`ROW ${id.padEnd(20)} h1 ${h1}, h2 ${h2}`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `HEADINGS: clean (${ids.length} routes at ${Number(arg('--width') || 390)} px, one title heading each)`;
  console.log(report);
  if (arg('--report')) fs.writeFileSync(arg('--report'), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
