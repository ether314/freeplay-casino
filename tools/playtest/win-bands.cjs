// Win-picture density check (art lane, queue 573 item 64): forces a five-of-a-kind win of the crown, the diamond and the star on the Gem Rush machine at each
// window and density, reads the halo or burst each winning cell draws (file and device px, as the browser resolved its `sizes` and srcset), and scores it against
// its master with tools/playtest/win-psnr.py. The forced stops go through a replaced crypto.getRandomValues for the first five draws of the spin only; the game code is
// unchanged. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/win-bands.cjs     (about a minute and a half: four windows at a time)
// Env: BASELINE (1 serves js/games/slots.js with the win bands switched off, what the game drew before queue 573 item 64),
//      VIEWS (WxH@DPR list; default the windows where the model of tools/assets/reel-bands.py finds a win picture under 41 dB without WIN_BANDS, and a few controls),
//      SYMS (default crown,diamond,star; the gems are cherry,lemon,grape,bell, the bars bar), SHOW (1 prints each picture's `sizes`, queue 573 item 120), IDS (route ids, default slots), MIN (the bar in dB, default 41), WAIT_MS (wait after the spin, default 3200), JOBS (default 4).
// Exits 1 when a win picture reads under MIN, or a forced win drew no picture.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (process.env.BASELINE === '1' && p === path.join(ROOT, 'js', 'games', 'slots.js')) {
    const src = fs.readFileSync(p, 'utf8');
    if (!src.includes('const winBands = gemRush ?')) throw new Error('BASELINE: the win bands line has moved');
    s.writeHead(200, { 'Content-Type': 'text/javascript' });
    return s.end(src.replace('const winBands = gemRush ?', "const winBands = false ?"));
  }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const DEFAULT_VIEWS = [
  '1280x720@1.28', '1280x720@1.32', '1440x900@1.04', '1440x900@1.075', '1920x1080@0.84', '1920x1080@0.86', // crown halo
  '1280x800@2.41', '1280x800@2.45', '1440x900@2.115', '1440x900@2.2', '1440x900@2.39', '1440x900@2.43', // diamond halo, B1 and B2
  '1920x1080@1.695', '1920x1080@1.8', '1920x1080@1.91', '1920x1080@1.945', // diamond halo, C
  '1440x900@2.45', '1920x1080@1.96', '1920x1080@1.972', // star burst
  '1280x720@1', '1920x1080@1', '1366x768@1.5', '1920x1080@2', '1536x864@1.25', // controls (the last is a box edge on the B2 class: queue 573 item 68)
].join(',');
const VIEWS = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(v.trim());
  if (!m) throw new Error('bad view ' + v);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const SYMS = (process.env.SYMS || 'crown,diamond,star').split(',');
const IDS = (process.env.IDS || 'slots').split(',');
const MIN = +(process.env.MIN || 41), WAIT_MS = +(process.env.WAIT_MS || 3200), JOBS = +(process.env.JOBS || 4);
const WIN_FILE = /-(halo|burst)(-\d+)?\.webp/;   // any copy size: the star burst has a 304 copy for the 801 to 900 px tablet (queue 573 item 93 found the probe skipping it)
const reading = (px, file) => {
  if (!/-\d+\.webp$/.test(file)) return 99;   // the 384 master is its own reference
  const out = require('child_process').spawnSync('python3', [path.join(__dirname, 'win-psnr.py'), String(px), file], { encoding: 'utf8' }).stdout;
  const m = /([\d.]+) dB/.exec(out);
  return m ? +m[1] : NaN;
};
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = [];
  for (const id of IDS) for (const v of VIEWS) jobs.push({ id, ...v });
  const results = [];
  const run = async ({ id, W, H, DPR }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    await ctx.addInitScript(() => {
      window.__stops = [];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => {
        if (window.__stops.length && buf instanceof Uint32Array && buf.length === 1) { buf[0] = window.__stops.shift(); return buf; }
        return orig(buf);
      };
    });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const btn = pg.getByRole('button', { name: 'SPIN', exact: true });
    for (const sym of SYMS) {
      const stops = await pg.evaluate(async (target) => {
        const m = await import('/js/games/slots-math.js');
        const n = m.STRIP_LENGTH;
        return [0, 1, 2, 3, 4].map((r) => { for (let s = 0; s < n; s++) if (m.gridAt([s, s, s, s, s])[r][1] === target) return s; return -1; });
      }, sym);
      if (stops.includes(-1)) { results.push({ id, W, H, DPR, sym, error: 'no stop' }); continue; }
      // up to three tries: the button must be enabled (a spin still running ignores the click), then the win pictures are polled for until WAIT_MS has passed
      let wins = [];
      for (let attempt = 0; attempt < 3 && !wins.length; attempt++) {
        for (let k = 0; k < 40 && !(await btn.isEnabled().catch(() => false)); k++) await pg.waitForTimeout(250);
        await pg.evaluate((st) => { window.__stops = st.slice(); }, stops);
        await btn.click({ timeout: 4000 }).catch(() => {});
        for (let waited = 0; waited < WAIT_MS * 2 && !wins.length; waited += 300) {
          await pg.waitForTimeout(300);
          if (waited < WAIT_MS * 0.6) continue;   // the halos land when the last reel stops
          // a winning cell is marked `win` once the last reel has stopped; only then are the animations paused at time 0, where the cell's pulse (a scale from 1 to 1.1) is at rest: the
          // model's box is the cell at rest, and the browser's choice of copy does not see the pulse. They are played again after the read, or the next spin would never move.
          // The box is the bounding rect: the Gem Rush cabinet is zoomed (css/scene.css), which a computed width does not report.
          if (!(await pg.evaluate(() => !!document.querySelector('.strip img.win')))) continue;
          const drawn = await pg.evaluate(() => {
            const paused = document.getAnimations();
            paused.forEach((a) => { try { a.pause(); a.currentTime = 0; } catch (e) { /* a finished animation */ } });
            const r = [...document.querySelectorAll('img')]
              .filter((e) => e.currentSrc && e.getBoundingClientRect().width > 0)
              .map((e) => ({ f: e.currentSrc.split('/').pop().split('?')[0], dev: Math.round(e.getBoundingClientRect().width * (window.devicePixelRatio || 1)), sym: e.dataset.sym, sizes: e.getAttribute('sizes') }));
            paused.forEach((a) => { try { a.play(); } catch (e) { /* gone */ } });
            return r;
          });
          wins = drawn.filter((d) => d.sym && WIN_FILE.test(d.f));   // reel cells only (they carry data-sym): the big-win card draws the same halos at its own size
        }
      }
      results.push({ id, W, H, DPR, sym, wins: [...new Map(wins.map((d) => [d.f + '@' + d.dev, d])).values()] });
      await pg.waitForTimeout(400);
    }
    await ctx.close();
  };
  let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
  await b.close();
  srv.close();
  let failed = false, lowest = 99, lines = 0;
  results.sort((a, b2) => a.id.localeCompare(b2.id) || a.W - b2.W || a.DPR - b2.DPR || a.sym.localeCompare(b2.sym));
  for (const r of results) {
    const tag = `${r.id} ${r.W}x${r.H}@${r.DPR} ${r.sym}`;
    if (r.error || !r.wins.length) { console.log(`${tag}: NO WIN PICTURE DRAWN ${r.error || ''}`); failed = true; continue; }
    for (const d of r.wins) {
      const v = reading(d.dev, d.f);
      lines++;
      lowest = Math.min(lowest, v);
      const bad = !(v >= MIN);
      if (bad) failed = true;
      console.log(`${tag}: ${d.f} at ${d.dev} px: ${v} dB${bad ? ' UNDER ' + MIN : ''}${process.env.SHOW === '1' ? ' [sizes: ' + d.sizes + ']' : ''}`);
    }
  }
  console.log(failed ? `RESULT: a win picture reads under ${MIN} dB or was not drawn (${lines} pictures read, lowest ${lowest})` : `RESULT: every win picture read at or above ${MIN} dB (${lines} pictures read, lowest ${lowest})`);
  process.exit(failed ? 1 : 0);
});
