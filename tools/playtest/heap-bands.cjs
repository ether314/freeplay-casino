// Gem Rush coin-heap density check (art lane, queue 573 item 69): opens the Gem Rush machine and the Boost machine at each window and density, puts the cabinet in each heap state as
// js/games/slots.js does (`pile-s`, `pile-m` or `pile-l`, with `star-win` for a win of stars alone), reads the heap picture the browser took (the request log of a fresh page: one state, one
// picture) and the box it is drawn in (the WIN counter's width on screen times the heap's share, `background-size` 20, 30 or 38 percent, times the device density; a heap is twice as wide as
// high), and scores each pair against its master with tools/assets/gemrush-heap-bands.py --pair.
// Usage: node tools/playtest/heap-bands.cjs     (about three minutes: four pages at a time)
// Env: BASELINE (1 serves css/scene.css without the generated heap bands, what the game drew before queue 573 item 69: the rules fall back to their image-set ladders),
//      VIEWS (WxH@DPR list; default windows of each height class at the densities where the ladders read under 41 dB, and controls), IDS (route ids, default slots,slotsboost),
//      MIN (the bar in dB, default 41), JOBS (default 4).
// Exits 1 when a heap reads under MIN, or no heap picture was fetched.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (process.env.BASELINE === '1' && p === path.join(ROOT, 'css', 'scene.css')) {
    const src = fs.readFileSync(p, 'utf8');
    s.writeHead(200, { 'Content-Type': 'text/css' });
    return s.end(src.replace(/\/\* gem rush heap bands: generated[\s\S]*?\/\* end of gem rush heap bands \*\//, ''));
  }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const DEFAULT_VIEWS = [
  '1366x700@1', '1366x700@1.9', '1280x800@0.95', '1280x800@1.7', '1280x800@2', '1536x864@0.9', '1536x864@1.25', '1536x864@1.5', '1536x864@2',
  '1920x1080@0.7', '1920x1080@1', '1920x1080@1.25', '1920x1080@1.5', '1920x1080@2', '1920x1080@2.4', '1920x1080@2.47',
  '1440x900@2.25', '1366x768@1.33', // controls
].join(',');
const VIEWS = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(v.trim());
  if (!m) throw new Error('bad view ' + v);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const IDS = (process.env.IDS || 'slots,slotsboost').split(',');
// the heap states a win leaves on the cabinet: a size, and a win of stars alone (teal heaps for the small and the medium, the gold or Boost-star large one)
const CASES = [
  { name: 'pile-l', cls: ['pile-l'] }, { name: 'pile-m', cls: ['pile-m'] }, { name: 'pile-s', cls: ['pile-s'] },
  { name: 'star pile-l', cls: ['star-win', 'pile-l'] }, { name: 'star pile-m', cls: ['star-win', 'pile-m'] }, { name: 'star pile-s', cls: ['star-win', 'pile-s'] },
];
const MIN = +(process.env.MIN || 41), JOBS = +(process.env.JOBS || 4);
const reading = (file, w) => {
  const out = spawnSync('python3', [path.join(ROOT, 'tools', 'assets', 'gemrush-heap-bands.py'), '--pair', file, String(w)], { encoding: 'utf8' }).stdout.trim();
  return out === '' ? NaN : +out;
};
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = [];
  for (const id of IDS) for (const v of VIEWS) for (const c of CASES) jobs.push({ id, ...v, c });
  const results = [];
  const run = async ({ id, W, H, DPR, c }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    const asked = [];
    pg.on('request', (r) => { const m = /\/(coin-pile[^/?]*\.webp)/.exec(r.url()); if (m) asked.push(m[1]); });
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const before = asked.length;
    const row = await pg.evaluate(async (cls) => {
      const cab = document.querySelector('.cabinet');
      const cell = document.querySelector('.hud-cell.win');
      if (!cab || !cell) return null;
      cab.classList.add(...cls);
      await new Promise((r) => setTimeout(r, 700));
      const rc = cell.getBoundingClientRect();
      const share = parseFloat((getComputedStyle(cell).backgroundSize.split(',')[1] || '').trim()) / 100;
      return { cellW: rc.width, share, d: window.devicePixelRatio || 1 };
    }, c.cls);
    if (row) { row.file = asked.length > before ? asked[asked.length - 1] : null; row.w = Math.floor(row.share * row.cellW * row.d + 0.5); }
    results.push({ id, W, H, DPR, c, row });
    await ctx.close();
  };
  let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
  await b.close();
  srv.close();
  let failed = false, lowest = 99;
  results.sort((a, c) => a.id.localeCompare(c.id) || a.W - c.W || a.DPR - c.DPR || a.c.name.localeCompare(c.c.name));
  for (const r of results) {
    const tag = `${r.id} ${r.W}x${r.H}@${r.DPR} ${r.c.name}`;
    if (!r.row || !r.row.file || !(r.row.w > 0)) { console.log(`${tag}: NO HEAP PICTURE`); failed = true; continue; }
    const v = reading(r.row.file, r.row.w);
    lowest = Math.min(lowest, v);
    const bad = !(v >= MIN);
    if (bad) failed = true;
    console.log(`${tag}: ${r.row.file} at ${r.row.w} px (counter ${r.row.cellW.toFixed(1)}): ${v} dB${bad ? ' UNDER ' + MIN : ''}`);
  }
  console.log(failed ? `RESULT: a heap reads under ${MIN} dB or was not drawn (lowest ${lowest})` : `RESULT: every heap read at or above ${MIN} dB (${results.length} read, lowest ${lowest})`);
  process.exit(failed ? 1 : 0);
});
