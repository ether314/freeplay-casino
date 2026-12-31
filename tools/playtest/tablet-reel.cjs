// Upright-tablet reel density check (art lane, queue 573 item 61): opens the Gem Rush slot at windows 601 to 900 px wide and 1000 px tall at several densities, one fresh browser
// context per (width, density) (an emulated density change does not reselect <img> sources reliably), reads the copy the browser took for each reel symbol (`currentSrc`) and
// the width it is drawn at in device px (layout width times density, rounded), and scores each pair against the symbol's master with tools/assets/tablet-reel-bands.py --pairs
// (the method of tools/assets/reel-bands.py). A pair under 41 dB is a failure.
// Usage: node tools/playtest/tablet-reel.cjs        (about two minutes: four contexts at a time)
//        SIDE=T node tools/playtest/tablet-reel.cjs   (queue 573 items 121 and 123: a window held sideways, 480 to 900 px wide (WLO=901 WHI=1100 for the wider windows) and 380 px high, 1x to 4x; SIDE=S is 300 px high; BASELINE=side serves the page without those clauses)
//        PHONE=1 node tools/playtest/tablet-reel.cjs  (queue 573 item 83: a phone window, 320 to 600 px wide, 1x to 4x; the clause is PHONE_BOX and the box is the smaller of two lines)
// Env: H (window height, default 1000; 390 reads a phone held sideways: the clause and the box are the same at every height from 320 up), WSTEP (width step in px, default 13; 601 and 900 are always read), DS (comma list of densities, default 1,1.1,1.25,1.5,1.75,2,2.25,2.5,3), IDS (routes, default slots,slotsboost), MIN (dB, default 41),
//      BASELINE (1 serves js/games/slots.js without the tablet clause, what the game drew before queue 573 item 61), JOBS (default 4).
// Exits 1 when a pair reads under MIN, or no reel symbol was found.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const BASELINE = process.env.BASELINE === '1', BASELINE_SIDE = process.env.BASELINE === 'side';   // BASELINE=side serves the page without the sideways clauses only (queue 573 item 121)
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (BASELINE_SIDE && p === path.join(ROOT, 'js', 'games', 'slots.js')) {
    const src = fs.readFileSync(p, 'utf8');
    s.writeHead(200, { 'Content-Type': 'text/javascript' });
    return s.end(src.replace(/const SIDE_T_BOX = [^\n]*;/, "const SIDE_T_BOX = '(max-width: 0px) 1px';").replace(/const SIDE_S_BOX = [^\n]*;/, "const SIDE_S_BOX = '(max-width: 0px) 1px';").replace(/const SIDE_T2_BOX = [^\n]*;/, "const SIDE_T2_BOX = '(max-width: 0px) 1px';").replace(/const SIDE_S2_BOX = [^\n]*;/, "const SIDE_S2_BOX = '(max-width: 0px) 1px';"));
  }
  if (BASELINE && p === path.join(ROOT, 'js', 'games', 'slots.js')) {
    const src = fs.readFileSync(p, 'utf8');
    s.writeHead(200, { 'Content-Type': 'text/javascript' });
    return s.end(src.replace(/const TABLET_BOX = `[^\n]*`;/, "const TABLET_BOX = '(max-width: 0px) 1px';").replace(/const PHONE_BOX = `[^\n]*`;/, "const PHONE_BOX = '(max-width: 0px) 1px';"));
  }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const PHONE = process.env.PHONE === '1';
// SIDE=T (a window held sideways, 331 to 430 px high) or SIDE=S (240 to 330 px high): queue 573 item 121; widths 480 to 900, 1x to 4x, the clause is SIDE_T_BOX or SIDE_S_BOX and the drawn box is the smaller of two lines (tools/assets/tablet-reel-bands.py SIDE_T_LINES, SIDE_S_LINES)
const SIDE = process.env.SIDE || '';
// a window 901 px wide and up (queue 573 item 123, WLO=901 WHI=1100): one line and a cap, [slope, offset, cap]
const SIDE2 = { T: [0.08984, 9.46795, 85.828], S: [0.09876, 8.80055, 95.969] };
const SIDE_LINES = { T: [[0.09089, 11.2357], [0.08545, 8.3339]], S: [[0.10001, 10.4134], [0.09400, 7.2047]] };
const H = +(process.env.H || (SIDE === 'T' ? 380 : SIDE === 'S' ? 300 : PHONE ? 800 : 1000)), WSTEP = +(process.env.WSTEP || (SIDE || PHONE ? 11 : 13)), JOBS = +(process.env.JOBS || 4), MIN = +(process.env.MIN || 41), IDS = (process.env.IDS || 'slots,slotsboost').split(',');
const DS = (process.env.DS || (SIDE || PHONE ? '1,1.25,1.5,2,2.25,2.625,3,3.5,4' : '1,1.1,1.25,1.5,1.75,2,2.25,2.5,3')).split(',').map(Number);
const [W_LO, W_HI] = SIDE ? [+(process.env.WLO || 480), +(process.env.WHI || 900)] : PHONE ? [320, 600] : [601, 900];
const widths = []; for (let w = W_LO; w < W_HI; w += WSTEP) widths.push(w); widths.push(W_HI);
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = []; for (const id of IDS) for (const W of widths) for (const d of DS) jobs.push({ id, W, d });
  const rows = []; let n = 0;
  const run = async ({ id, W, d }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: d });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(900);
    const seen = await pg.evaluate(() => {
      const out = {};
      for (const e of document.querySelectorAll('.strip img[data-sym]')) {
        const rc = e.getBoundingClientRect();
        if (rc.width > 0 && !out[e.dataset.sym]) out[e.dataset.sym] = [e.currentSrc.split('/').pop().split('?')[0], rc.width];
      }
      return out;
    });
    rows.push({ id, W, d, seen });
    await ctx.close();
  };
  await Promise.all(Array.from({ length: JOBS }, async () => { while (n < jobs.length) await run(jobs[n++]); }));
  await b.close(); srv.close();
  rows.sort((a, c) => a.id.localeCompare(c.id) || a.W - c.W || a.d - c.d);
  // the sprite name of a symbol is its file's stem (the `data-sym` of a reel image is the symbol's own name)
  const triples = [], idx = [];
  for (const r of rows) for (const [sym, [file, w]] of Object.entries(r.seen)) {
    const stem = file.replace(/(-\d+)?\.webp$/, '');
    triples.push([stem, file, Math.round(w * r.d)]); idx.push({ id: r.id, W: r.W, d: r.d, sym, file, box: Math.round(w * r.d), css: w });
  }
  if (!triples.length) { console.log('RESULT: no reel symbol found'); process.exit(1); }
  const out = spawnSync('python3', [path.join(ROOT, 'tools', 'assets', 'tablet-reel-bands.py'), '--pairs'], { input: JSON.stringify(triples), encoding: 'utf8', maxBuffer: 1 << 26 });
  if (out.status) { console.log(out.stderr); process.exit(1); }
  const readings = JSON.parse(out.stdout);
  // the layout box against the formula the `sizes` clause uses (0.17599 * width - 9.992, capped at 146.39; on a phone the smaller of 0.188 * width - 16.3975 and the tablet line)
  const formula = (W) => SIDE ? (W >= 901 ? Math.min(SIDE2[SIDE][0] * W - SIDE2[SIDE][1], SIDE2[SIDE][2]) : Math.min(...SIDE_LINES[SIDE].map(([a, c]) => a * W - c))) : PHONE ? Math.min(0.188 * W - 16.3975, 0.17599 * W - 9.992) : Math.min(0.17599 * W - 9.992, 146.39);
  let dev = 0; for (const x of idx) dev = Math.max(dev, Math.abs(x.css - formula(x.W)));
  console.log(`layout box against the formula: at most ${dev.toFixed(3)} px off`);
  let bad = 0, lowest = 99;
  readings.forEach((v, i) => { lowest = Math.min(lowest, v); if (!(v >= MIN)) { bad++; const x = idx[i]; console.log(`${x.id} ${x.sym} ${x.W}@${x.d}: ${x.file} at ${x.box} px: ${v} dB UNDER ${MIN}`); } });
  console.log(bad ? `RESULT: ${bad} of ${readings.length} reel pairs read under ${MIN} dB (lowest ${lowest})` : `RESULT: every reel pair read at or above ${MIN} dB (${readings.length} read on ${IDS.length} routes at ${widths.length} widths and ${DS.length} densities, lowest ${lowest}; box ${dev.toFixed(3)} px off the formula at most)`);
  process.exit(bad ? 1 : 0);
});
