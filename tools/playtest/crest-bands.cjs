// Big-win crest density check (art lane, queue 573 item 66): opens the Gem Rush big-win banner as js/games/slots.js does (winBanner, then the gem-tier class) at each window and
// density on the gold slot and the Boost slot, reads the crest picture the browser took (the computed background-image of `.bw-inner::after`) and the width it is drawn at in
// device px (the layout width: the entrance animation scales the crest, which the browser's choice of picture does not see), and scores each pair against its master with
// tools/assets/bigwin-crest-bands.py --pair (the method of bigwin-crest-psnr.py).
// Usage: node tools/playtest/crest-bands.cjs     (about a minute and a half: four windows at a time)
// Env: BASELINE (1 serves css/scene.css without the generated crest bands, what the game drew before queue 573 item 66),
//      VIEWS (WxH@DPR list; default windows 472 px wide and up at the densities where the hand-written rules read under 41 dB, and controls), MIN (the bar in dB, default 41), JOBS (default 4).
// Exits 1 when a crest reads under MIN, or the banner did not show.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (process.env.BASELINE === '1' && p === path.join(ROOT, 'css', 'scene.css')) {
    const src = fs.readFileSync(p, 'utf8');
    s.writeHead(200, { 'Content-Type': 'text/css' });
    return s.end(src.replace(/\/\* bigwin crest bands: generated[\s\S]*?\/\* end of bigwin crest bands \*\//, ''));
  }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const DEFAULT_VIEWS = [
  '1280x800@1.05', '1280x800@1.06', '1280x800@1.1', '1280x800@1.15', '1280x800@1.2', '1280x800@1.25', '1366x768@1.33', '1280x720@1.4', '1440x900@1.45', '1920x1080@1.49', '600x800@1.3', '768x1024@1.25', '1024x768@1.15', '1440x900@1.18',
  '1280x800@1', '1920x1080@0.8', '1280x800@1.5', '1280x800@1.75', '1280x800@2', '1440x900@2.25', '1920x1080@2.49', // controls
].join(',');
const VIEWS = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(v.trim());
  if (!m) throw new Error('bad view ' + v);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const MIN = +(process.env.MIN || 41), JOBS = +(process.env.JOBS || 4);
const reading = (px, file) => {
  const out = spawnSync('python3', [path.join(ROOT, 'tools', 'assets', 'bigwin-crest-bands.py'), '--pair', file, String(px)], { encoding: 'utf8' }).stdout.trim();
  return out === '' ? NaN : +out;
};
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const jobs = [];
  for (const id of ['slots', 'slotsboost']) for (const v of VIEWS) jobs.push({ id, ...v });
  const results = [];
  const run = async ({ id, W, H, DPR }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1500);
    const row = await pg.evaluate(async () => {
      const fx = await import('/js/fx.js');
      fx.winBanner('BIG WIN', 500);
      await new Promise((r) => setTimeout(r, 300));
      const bw = [...document.querySelectorAll('.bw')].pop();
      if (!bw) return null;
      bw.classList.add('gem-tier');
      await new Promise((r) => setTimeout(r, 1400));
      const inner = bw.querySelector('.bw-inner');
      const cs = getComputedStyle(inner, '::after');
      const url = /url\("?([^")]+)"?\)/.exec(cs.backgroundImage);
      return { file: url ? url[1].split('/').pop() : null, width: parseFloat(cs.width) * (window.devicePixelRatio || 1) };
    });
    results.push({ id, W, H, DPR, row });
    await ctx.close();
  };
  let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
  await b.close();
  srv.close();
  let failed = false, lowest = 99;
  results.sort((a, c) => a.id.localeCompare(c.id) || a.W - c.W || a.DPR - c.DPR);
  for (const r of results) {
    const tag = `${r.id} ${r.W}x${r.H}@${r.DPR}`;
    if (!r.row || !r.row.file) { console.log(`${tag}: NO CREST`); failed = true; continue; }
    const px = Math.round(r.row.width);
    const v = reading(px, r.row.file);
    lowest = Math.min(lowest, v);
    const bad = !(v >= MIN);
    if (bad) failed = true;
    console.log(`${tag}: ${r.row.file} at ${px} px: ${v} dB${bad ? ' UNDER ' + MIN : ''}`);
  }
  console.log(failed ? `RESULT: a crest reads under ${MIN} dB or was not shown (lowest ${lowest})` : `RESULT: every crest read at or above ${MIN} dB (${results.length} read, lowest ${lowest})`);
  process.exit(failed ? 1 : 0);
});
