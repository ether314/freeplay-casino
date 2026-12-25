// Paytable icon sweep: opens each route's Paytable at each size, reads every icon's file and drawn device px
// (the `?pt` copies, see slots.js spriteImg), and checks each against its master with win-psnr.py.
// Exits 1 if any icon is under 39 dB or missing. Art lane notes: docs/lanes/art.md.
// Env: TRUTH (1 to score each copy against its PNG truth, tools/playtest/truth-psnr.py, not the webp master), SCROLL (1 to scroll the page down before reading, for lazy images), SCROLL_PX (one fixed scroll instead), SIZES (WxH@DPR list, default '390x844@2,1920x1080@1'), IDS (route ids, default 'slots'),
//      SELECTOR (images to read, default '.paytable img'), CLICK (0 to skip opening the Paytable, e.g. for the lobby tiles).
// Example: SIZES=390x844@2 IDS=slots node tools/playtest/paytable-sweep.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const SIZES = (process.env.SIZES || '390x844@2,1920x1080@1').split(',').map((s) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(s.trim());
  if (!m) throw new Error('bad size ' + s);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const IDS = (process.env.IDS ?? 'slots').split(',');
const SELECTOR = process.env.SELECTOR || '.paytable img';
const CLICK = process.env.CLICK !== '0';
const SCROLL = process.env.SCROLL === '1';
const SCROLL_PX = +(process.env.SCROLL_PX || 0);
let failed = false;
let checked = 0, vector = 0;
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  for (const id of IDS) for (const { W, H, DPR } of SIZES) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    // SAVE_DATA=1 reports Save-Data to the page, so the lobby takes the sprite hero (no 3D): the path of the hero gems
    if (process.env.SAVE_DATA === '1') await ctx.addInitScript(() => { Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' }, configurable: true }); });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    // FREEZE=1 (default): pause the page's animations at time 0 (the hero gems float) so each capture reads the same drawn size and position
    if (process.env.FREEZE !== '0') await pg.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; })); // at time 0, so every run reads the same frame (a pause at a random phase moved the gem 10 px in some runs)
    if (CLICK) { await pg.getByText('Paytable', { exact: true }).first().click().catch(() => {}); await pg.waitForTimeout(1500); }
    if (SCROLL_PX) {
      // one fixed scroll (e.g. 400 px): the first screen after a known scroll, for the lazy tiles
      await pg.mouse.wheel(0, SCROLL_PX); await pg.waitForTimeout(1200);
    } else if (SCROLL) {
      // lazy tiles load as the page scrolls: go down in steps, then wait for the images
      for (let y = 0; y < 12; y++) { await pg.mouse.wheel(0, 700); await pg.waitForTimeout(250); }
      await pg.waitForTimeout(800);
    }
    // BG=1: the picture is a CSS background (an image-set, e.g. the Gem Rush logo), which has no currentSrc. Its box is
    // SELECTOR's element; the copy is the one the page fetched whose URL matches BGPAT (resource timing). Art queue 422.
    const icons = await pg.evaluate(({ SEL, BG, PAT }) => {
      const dpr = window.devicePixelRatio || 1;
      if (BG) {
        const el = document.querySelector(SEL);
        if (!el) return [];
        const dev = Math.round(el.getBoundingClientRect().width * dpr);
        const names = new Set(performance.getEntriesByType('resource').map((e) => e.name)
          .filter((n) => /\.webp/.test(n) && new RegExp(PAT).test(n)));
        return [...names].map((n) => ({ f: n.split('/').pop().split('?')[0], dev })).filter((i) => i.dev > 0);
      }
      return [...document.querySelectorAll(SEL)].map((e) => ({
        f: e.currentSrc.split('/').pop().split('?')[0],
        dev: Math.round(e.getBoundingClientRect().width * dpr),
      })).filter((i) => i.dev > 0);
    }, { SEL: SELECTOR, BG: process.env.BG === '1', PAT: process.env.BGPAT || 'logo-' });
    await ctx.close();
    console.log(`== ${id || "lobby"} ${CLICK ? "Paytable" : "page"} at ${W}x${H} at ${DPR}x: ${icons.length} icons`);
    if (!icons.length) { console.log('   no Paytable icons found'); failed = true; continue; }
    vector += icons.filter((i) => i.f.endsWith('.svg')).length;
    const byPx = new Map();
    for (const i of icons) { if (!byPx.has(i.dev)) byPx.set(i.dev, new Set()); byPx.get(i.dev).add(i.f); }
    for (const [px, names] of [...byPx].sort((a, b) => a[0] - b[0])) {
      checked += [...names].filter((n) => !n.endsWith('.svg')).length;
      // TRUTH=1 measures each copy against its PNG truth (tools/playtest/truth-psnr.py), not its 384 webp master (art queue 416)
      const scorer = process.env.TRUTH === '1' ? 'truth-psnr.py' : 'win-psnr.py';
      const r = spawnSync('python3', ['-I', path.join(__dirname, scorer), String(px), ...names], { encoding: 'utf8' });
      process.stdout.write(r.stdout.split('\n').map((l) => (l ? '   ' + l : l)).join('\n'));
      if (r.status !== 0) failed = true;
    }
  }
  await b.close();
  srv.close();
  const note = `${checked} raster icons checked, ${vector} vector (SVG) icons skipped`;
  if (!checked && !failed) console.log(`RESULT: no raster icons on these routes (${vector} vector icons, nothing to measure)`);
  else console.log(failed ? `RESULT: an icon is under 39 dB or missing (${note})` : `RESULT: every icon at or above 39 dB (${note})`);
  process.exit(failed ? 1 : 0);
});
