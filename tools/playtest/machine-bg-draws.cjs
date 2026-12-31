// Background-picture density check (art lane, queue 573 item 124): opens a route (default the Gem Rush slot) at each window and density, and for every element and its ::before and
// ::after with a CSS `background-image` that is a raster file, reads the picture's natural width, the width it is drawn at in device px (the resolved `background-size` of the element's
// box, times the density; an ancestor `zoom` is taken from the ratio of the bounding rect to the layout width) and the file's size on disk. machine-draws.cjs reads `img` elements only, so
// the frame, plaque, bezel, SPIN and bet pictures (all backgrounds, and all inside the zoomed frame of a window held sideways) were never read there.
// A picture whose natural width is more than MAXR (default 1.5) times its drawn width and whose file is at least MINB bytes (default 8000) is a finding; the probe exits 1 on one.
// Usage: node tools/playtest/machine-bg-draws.cjs                 (about a minute for the ten default views)
// Env: VIEWS (WxH@DPR list, default ten windows held sideways), IDS (routes, default slots), MAXR, MINB, ALL (1 lists every background, not only findings), JOBS (default 4),
// BIGWIN (1 opens the big-win banner first, as a game does, tags it `gem-tier` on a Gem Rush route, and reads only the banner's pictures: the ribbon and the crest; queue 573 item 126).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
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
const DEFAULT_VIEWS = '568x320@2,568x320@3,667x375@2,740x360@3,800x360@3,844x390@3,851x393@2.75,896x414@2,915x412@2.625,932x430@3';
const VIEWS = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(v.trim());
  if (!m) throw new Error('bad view ' + v);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const IDS = (process.env.IDS || 'slots').split(','), MAXR = +(process.env.MAXR || 1.5), MINB = +(process.env.MINB || 8000), JOBS = +(process.env.JOBS || 4), ALL = process.env.ALL === '1', BIGWIN = process.env.BIGWIN === '1';
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = []; for (const id of IDS) for (const v of VIEWS) jobs.push({ id, ...v });
  const rows = []; let n = 0;
  const run = async ({ id, W, H, DPR }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1400);
    // the lobby renders its tile art as the page scrolls (queue 145 a): without a scroll the tiles below the fold are not in the DOM, so their pictures were never read
    if (id === 'lobby' || process.env.SCROLL === '1') {
      const hh = await pg.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < hh; y += 500) { await pg.evaluate((yy) => window.scrollTo(0, yy), y); await pg.waitForTimeout(50); }
      await pg.evaluate(() => window.scrollTo(0, 0));
      await pg.waitForTimeout(400);
    }
    if (BIGWIN) {
      await pg.evaluate(async () => {
        const m = await import('./js/fx.js');
        m.winBanner('BIG WIN', 1234);
        const bw = [...document.querySelectorAll('.bw')].pop();
        if (bw && document.querySelector('.machine-gem-rush')) bw.classList.add('gem-tier');
      });
      await pg.waitForTimeout(500);
    }
    const found = await pg.evaluate(async (SEL) => {
      const out = [];
      const nat = {};
      const natural = (u) => nat[u] ??= new Promise((res) => { const im = new Image(); im.onload = () => res([im.naturalWidth, im.naturalHeight]); im.onerror = () => res([0, 0]); im.src = u; });
      const label = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
      for (const e of document.querySelectorAll(SEL)) {
        const rc = e.getBoundingClientRect();
        if (rc.width <= 0 || rc.height <= 0) continue;
        const lw = e.offsetWidth || rc.width;
        const zoom = lw ? rc.width / lw : 1;
        for (const pseudo of ['', '::before', '::after']) {
          const cs = getComputedStyle(e, pseudo || null);
          if (!cs.backgroundImage || cs.backgroundImage === 'none') continue;
          if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
          const urls = [...cs.backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]);
          const sizes = cs.backgroundSize.split(/,(?![^(]*\))/).map((x) => x.trim());
          let boxW = rc.width, boxH = rc.height;
          if (pseudo) {
            boxW = parseFloat(cs.width) * zoom; boxH = parseFloat(cs.height) * zoom;
            if (!(boxW > 0 && boxH > 0)) continue;
          }
          for (let i = 0; i < urls.length; i++) {
            const u = new URL(urls[i], location.href).pathname;
            if (!/\.(webp|png|jpe?g)$/i.test(u)) continue;
            const [nw, nh] = await natural(urls[i]);
            if (!nw) continue;
            const sz = (sizes[i] ?? sizes[sizes.length - 1] ?? 'auto').split(/\s+/);
            const lenW = (t, ref, fallback) => t === 'auto' || !t ? fallback : t.endsWith('%') ? parseFloat(t) / 100 * ref : t.endsWith('px') ? parseFloat(t) * zoom : fallback;
            let dw;
            if (sz[0] === 'cover') dw = Math.max(boxW / nw, boxH / nh) * nw;
            else if (sz[0] === 'contain') dw = Math.min(boxW / nw, boxH / nh) * nw;
            else {
              const hasW = sz[0] !== 'auto';
              dw = hasW ? lenW(sz[0], boxW, nw) : (sz[1] && sz[1] !== 'auto' ? lenW(sz[1], boxH, nh) / nh * nw : nw);   // `auto` takes its width from the height when only that is set
            }
            out.push({ sel: label(e) + pseudo, url: u, nw, drawn: dw, size: cs.backgroundSize });
          }
        }
      }
      return out;
    }, BIGWIN ? '.bw, .bw *' : 'body *');
    for (const f of found) rows.push({ id, W, H, DPR, ...f, dev: f.drawn * DPR });
    await ctx.close();
  };
  await Promise.all(Array.from({ length: JOBS }, async () => { while (n < jobs.length) await run(jobs[n++]); }));
  await b.close(); srv.close();
  const bytes = (u) => { const p = path.join(ROOT, decodeURIComponent(u)); return fs.existsSync(p) ? fs.statSync(p).size : 0; };
  const seen = new Set(); let bad = 0, total = 0;
  rows.sort((a, c) => a.id.localeCompare(c.id) || a.W - c.W || a.DPR - c.DPR || a.sel.localeCompare(c.sel));
  for (const r of rows) {
    const key = `${r.id} ${r.W}x${r.H}@${r.DPR} ${r.sel} ${r.url}`;
    if (seen.has(key)) continue; seen.add(key);
    total++;
    const size = bytes(r.url), ratio = r.nw / r.dev, over = ratio > MAXR && size >= MINB;
    if (over) bad++;
    if (over || ALL) console.log(`${r.id} ${r.W}x${r.H}@${r.DPR} ${r.sel.slice(0, 48)}: ${r.url.split('/').pop()} (${r.nw} px, ${size} bytes) drawn ${r.dev.toFixed(0)} device px, ${ratio.toFixed(2)} times${over ? ' OVER ' + MAXR : ''} [${r.size}]`);
  }
  console.log(bad ? `RESULT: ${bad} of ${total} background pictures are drawn at more than ${MAXR} times their box (and ${MINB} bytes or more)` : `RESULT: no background picture of ${MINB} bytes or more is drawn at more than ${MAXR} times its box (${total} read on ${IDS.length} routes at ${VIEWS.length} views)`);
  process.exit(bad ? 1 : 0);
});
