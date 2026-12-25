// Big-win ribbon density check (art lane, queue 573 item 67): opens the win banner as js/fx.js does (winBanner, with the Gem Rush crest class and a star line where the case has
// them) at each window and density, reads the ribbon picture the browser took (the request log of a fresh page, one banner; the computed background-image of `.bw-inner::before` is only its first picture
// when the rule is an image-set) and the box it is drawn in (the banner's inner box, widened to 112 percent and 118 percent as tall, times the device density), and scores each pair against the 2240
// copy with tools/assets/bigwin-ribbon-bands.py --pair (the truth the lane has always used for the ribbon, tools/assets/ribbon-640.py --psnr).
// Usage: node tools/playtest/ribbon-bands.cjs     (about two minutes: four windows at a time)
// Env: BASELINE (1 serves css/app.css without the generated ribbon bands, what the game drew before queue 573 item 67),
//      VIEWS (WxH@DPR list; default desktop windows at the densities where the hand-written rules read under 41 dB, and controls), MIN (the bar in dB, default 41), JOBS (default 4).
// Exits 1 when a ribbon reads under MIN, or the banner did not show.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (process.env.BASELINE === '1' && p === path.join(ROOT, 'css', 'app.css')) {
    const src = fs.readFileSync(p, 'utf8');
    s.writeHead(200, { 'Content-Type': 'text/css' });
    return s.end(src.replace(/\/\* bigwin ribbon bands: generated[\s\S]*?\/\* end of bigwin ribbon bands \*\//, ''));
  }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const DEFAULT_VIEWS = [
  '1280x800@1', '1366x768@1', '1920x1080@1', '1280x720@1.25', '1536x864@1.25', '1440x900@1.5', '1440x900@2', '1920x1080@2', '1280x800@0.75', '1280x800@0.9', '1280x800@1.1', '902x700@1', '1024x768@1.33',
  '1920x1080@2.25', '1920x1080@2.5', '1280x800@0.5', // controls: the band's far end and the rules outside it
].join(',');
const VIEWS = (process.env.VIEWS || DEFAULT_VIEWS).split(',').map((v) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(v.trim());
  if (!m) throw new Error('bad view ' + v);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
// the banners a desktop shows: the Gem Rush card with its crest, with a star line, a plain one-line title, a short and a long title, a two-line one
const CASES = [
  { name: 'gem BIG WIN', title: 'BIG WIN', amount: 500, gem: true },
  { name: 'gem star SUPERB WIN', title: 'SUPERB WIN', amount: 123456.78, gem: true, sub: '5 Stars' },
  { name: 'ACE', title: 'ACE', amount: 12.5 },
  { name: 'ALL DIFFERENT', title: 'ALL DIFFERENT', amount: 1234.5 },
  { name: 'COIN PATTERN', title: 'COIN PATTERN', amount: 1234.5 },
];
const MIN = +(process.env.MIN || 41), JOBS = +(process.env.JOBS || 4);
const reading = (file, w, h) => {
  const out = spawnSync('python3', [path.join(ROOT, 'tools', 'assets', 'bigwin-ribbon-bands.py'), '--pair', file, String(w), String(h)], { encoding: 'utf8' }).stdout.trim();
  return out === '' ? NaN : +out;
};
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const jobs = [];
  for (const v of VIEWS) for (const c of CASES) jobs.push({ ...v, c });
  const results = [];
  const run = async ({ W, H, DPR, c }) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    const asked = [];
    pg.on('request', (r) => { const m = /\/(ribbon[^/]*\.webp)/.exec(r.url()); if (m) asked.push(m[1]); });
    await pg.goto(base + '#/slots', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const row = await pg.evaluate(async ({ title, amount, gem, sub }) => {
      const fx = await import('/js/fx.js');
      fx.winBanner(title, amount, null, sub || null);
      await new Promise((r) => setTimeout(r, 300));
      const bw = [...document.querySelectorAll('.bw')].pop();
      if (!bw) return null;
      if (gem) bw.classList.add('gem-tier');
      await new Promise((r) => setTimeout(r, 2200));   // the amount has counted up: the inner box is at its final width
      const inner = bw.querySelector('.bw-inner');
      const url = /url\("?([^")]+)"?\)/.exec(getComputedStyle(inner, '::before').backgroundImage);
      const d = window.devicePixelRatio || 1;
      return { file: url ? url[1].split('/').pop() : null, w: Math.floor(1.12 * inner.clientWidth * d + 0.5), h: Math.floor(1.18 * inner.clientHeight * d + 0.5), iw: inner.clientWidth, ih: inner.clientHeight };
    }, c);
    if (row && asked.length) row.file = asked[asked.length - 1];   // the request log is what the browser took; a computed image-set only shows its first picture
    results.push({ W, H, DPR, c, row });
    await ctx.close();
  };
  let next = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
  await b.close();
  srv.close();
  let failed = false, lowest = 99;
  results.sort((a, c) => a.W - c.W || a.DPR - c.DPR || a.c.name.localeCompare(c.c.name));
  for (const r of results) {
    const tag = `${r.W}x${r.H}@${r.DPR} ${r.c.name}`;
    if (!r.row || !r.row.file) { console.log(`${tag}: NO RIBBON`); failed = true; continue; }
    const v = reading(r.row.file, r.row.w, r.row.h);
    lowest = Math.min(lowest, v);
    const bad = !(v >= MIN);
    if (bad) failed = true;
    console.log(`${tag}: ${r.row.file} in ${r.row.w}x${r.row.h} px (inner ${r.row.iw}x${r.row.ih}): ${v} dB${bad ? ' UNDER ' + MIN : ''}`);
  }
  console.log(failed ? `RESULT: a ribbon reads under ${MIN} dB or was not shown (lowest ${lowest})` : `RESULT: every ribbon read at or above ${MIN} dB (${results.length} read, lowest ${lowest})`);
  process.exit(failed ? 1 : 0);
});
