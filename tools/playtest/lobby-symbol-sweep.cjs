// Lobby symbol density sweep (art lane, queue 573 item 55; tools/playtest/lobby-symbols.cjs is the older check of decoded width against drawn width at three screens, this one scores the picks): opens the lobby at several windows and densities, one fresh browser context per (window, density) (an emulated
// density change does not reselect <img> sources reliably), reads the copy the browser took for every symbol picture (`currentSrc` of an `img` under assets/symbols-3d/webp)
// and the width it is drawn at in device px (layout width times density, rounded), and scores each pair against the symbol's master with
// tools/assets/tablet-reel-bands.py --pairs (the PSNR of machine-draws.cjs: both premultiplied, Lanczos-resized to the drawn box, over the page colour). A pair under MIN is a failure.
// machine-draws.cjs reads one view in about eight seconds and sweeps nothing; this reads four contexts at a time, so a sweep of 100 views takes a few minutes.
// Usage: node tools/playtest/lobby-symbol-sweep.cjs
// Env: WINDOWS (comma list of WxH, default 1280x800,1366x768,390x844,768x1024,700x900), DS (comma list of densities, default 1,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4,1.5,1.6,1.7,1.75,1.8,2,2.25,2.5,2.625,2.75,3),
//      MIN (dB, default 41), JOBS (default 4), ROUTE (default '' the lobby; a route id such as slots reads that screen's symbols instead).
//      FLAT=1 hides WebGL from the page, so the lobby draws the flat hero's sprite gems (the fallback for a device with no 3D hero).
//      BOXES=1 prints every pair read (the layout box of each tile kind at each window), not only the pairs under MIN.
//      ASK=1 also prints each flagged pair's `sizes` string, srcset and the picture's source media, to find the clause that chose the copy.
// Exits 1 when a pair reads under MIN, or no symbol picture was found.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const MIN = +(process.env.MIN || 41), JOBS = +(process.env.JOBS || 4), ROUTE = process.env.ROUTE || '', ASK = process.env.ASK === '1', BOXES = process.env.BOXES === '1', FLAT = process.env.FLAT === '1';
const WINDOWS = (process.env.WINDOWS || '1280x800,1366x768,390x844,768x1024,700x900').split(',').map((s) => s.split('x').map(Number));
const DS = (process.env.DS || '1,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4,1.5,1.6,1.7,1.75,1.8,2,2.25,2.5,2.625,2.75,3').split(',').map(Number);
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = []; for (const [W, H] of WINDOWS) for (const d of DS) jobs.push({ W, H, d });
  const rows = []; const pageErrors = []; let n = 0;
  const run = async ({ W, H, d }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: d });
    if (FLAT) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(t) ? null : g.call(this, t, ...r); }; });   // no WebGL: the lobby shows the flat hero's sprite gems
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => pageErrors.push(`${W}x${H}@${d}: ${e}`));
    await pg.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
    await pg.waitForTimeout(2500);
    for (let y = 0; y < 10; y++) { await pg.mouse.wheel(0, 700); await pg.waitForTimeout(150); }
    await pg.waitForFunction(() => [...document.querySelectorAll('img')].every((i) => !/\/assets\/symbols-3d\/webp\//.test(`${i.getAttribute('src') || ''} ${i.getAttribute('srcset') || ''}`) || !!i.currentSrc), null, { timeout: 8000 }).catch(() => {});
    const seen = await pg.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('img')) {
        const src = e.currentSrc || '';
        if (!/\/assets\/symbols-3d\/webp\//.test(src)) continue;
        const rc = e.getBoundingClientRect();
        if (rc.width <= 0) continue;
        const pic = e.parentElement && e.parentElement.tagName === 'PICTURE' ? [...e.parentElement.querySelectorAll('source')].map((s) => `${s.media} => ${s.srcset}`) : [];
        const own = (n) => (n && n.className && n.className.baseVal === undefined ? String(n.className).trim().split(/\s+/).slice(0, 3).join('.') : '');
        const host = e.closest('.art, .hero, .crest, [class*="art-"]');
        // the drawn box: a tilted sprite's bounding rectangle is wider than the picture (92 px tilted 10 degrees reads 106.6), and the browser draws the copy at the layout size (a rotation does
        // not scale), so a rectangle wider than the computed width times the scales up the tree (transform scale, `scale`, `zoom`) is read at that width (the rule of tools/playtest/machine-draws.cjs)
        let sc = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n), t = c.transform; if (t && t !== 'none') { const m = new DOMMatrix(t); sc *= Math.hypot(m.a, m.b) || 1; } if (c.scale && c.scale !== 'none') sc *= parseFloat(c.scale) || 1; sc *= parseFloat(c.zoom) || 1; }
        const lw = parseFloat(getComputedStyle(e).width) * sc;
        out.push({ file: src.split('/').pop().split('?')[0], css: lw > 0 && rc.width > lw + 0.5 ? lw : rc.width, cls: own(e), host: own(host), sizes: e.getAttribute('sizes') || '', srcset: e.getAttribute('srcset') || '', pic });
      }
      return out;
    });
    rows.push({ W, H, d, seen });
    await ctx.close();
  };
  await Promise.all(Array.from({ length: JOBS }, async () => { while (n < jobs.length) await run(jobs[n++]); }));
  await b.close(); srv.close();
  rows.sort((a, c) => a.W - c.W || a.H - c.H || a.d - c.d);
  const triples = [], idx = [], dedupe = new Set();
  for (const r of rows) for (const s of r.seen) {
    const box = Math.round(s.css * r.d);
    const key = `${r.W}x${r.H}@${r.d} ${s.file} ${box} ${s.host} ${s.cls}`;
    if (dedupe.has(key)) continue; dedupe.add(key);
    triples.push([s.file.replace(/(-\d+)?\.webp$/, ''), s.file, box]); idx.push({ ...r, ...s, box });
  }
  if (!triples.length) { console.log('RESULT: no symbol picture found'); process.exit(1); }
  const out = spawnSync('python3', ['-I', path.join(ROOT, 'tools', 'assets', 'tablet-reel-bands.py'), '--pairs'], { input: JSON.stringify(triples), encoding: 'utf8', maxBuffer: 1 << 26 });
  if (out.status) { console.log(out.stderr); process.exit(1); }
  const readings = JSON.parse(out.stdout);
  let bad = 0, lowest = 99; const byFile = new Map();
  readings.forEach((v, i) => {
    lowest = Math.min(lowest, v);
    if (BOXES) { const x = idx[i]; console.log(`box ${x.W}x${x.H}@${x.d} ${x.host || '-'} ${x.cls}: ${x.file} ${x.box} px (${x.css.toFixed(1)} CSS): ${v} dB`); }
    if (v >= MIN) return;
    bad++; const x = idx[i];
    console.log(`${x.W}x${x.H}@${x.d} ${x.host || '-'} ${x.cls}: ${x.file} at ${x.box} px (${x.css.toFixed(1)} CSS): ${v} dB UNDER ${MIN}`);
    if (ASK) { console.log(`    sizes: ${x.sizes}`); console.log(`    srcset: ${x.srcset}`); for (const m of x.pic) console.log(`    source: ${m}`); }
    byFile.set(x.file, (byFile.get(x.file) || 0) + 1);
  });
  for (const e of pageErrors) console.log(`page error: ${e}`);
  console.log([...byFile].sort((a, c) => c[1] - a[1]).map(([f, k]) => `${f} ${k}`).join(', '));
  console.log(bad || pageErrors.length ? `RESULT: ${bad} of ${readings.length} symbol pairs read under ${MIN} dB (lowest ${lowest}), ${pageErrors.length} page errors` : `RESULT: every symbol pair read at or above ${MIN} dB (${readings.length} pairs read at ${WINDOWS.length} windows and ${DS.length} densities, lowest ${lowest})`);
  process.exit(bad || pageErrors.length ? 1 : 0);
});
