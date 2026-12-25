// Spins a slot route until a target win picture is drawn, and logs every win picture drawn on the way.
// Unlike a probe that stops at the first win, this one keeps going until TARGET matches or MAX_MS runs out,
// so rare symbols (the star burst, the non-halo sins) can be seen. Used by the art lane (docs/lanes/art.md).
// Env: IDS (route ids, comma list, default slots), W, H, DPR (viewport; default 390 x 844 at 2x),
//      TARGET (regex on the picture file name, default 'star-burst'), MAX_MS (time budget, default 480000),
//      WAIT_MS (wait after a spin, default 2200).
// Prints one line per route: the spin count, every file drawn (name, device px), and whether TARGET was drawn.
// Exits 0 whether or not the target was seen; the report is the result.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const IDS = (process.env.IDS || 'slots').split(',');
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 2);
const TARGET = new RegExp(process.env.TARGET || 'star-burst');
const MAX_MS = +(process.env.MAX_MS || 480000), WAIT_MS = +(process.env.WAIT_MS || 2200);
const WIN_FILE = /-(win|halo|burst)(-(288|128|192|64))?\.webp/;
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  for (const id of IDS) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const pg = await ctx.newPage();
    await pg.goto(base + '#/' + id, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const started = Date.now(), seen = new Map();
    let spins = 0, hit = false;
    const btn = pg.getByRole('button', { name: 'SPIN', exact: true });
    if (!(await btn.count())) { console.log(id, 'no spin button'); await ctx.close(); continue; }
    while (Date.now() - started < MAX_MS && !hit) {
      await btn.click({ timeout: 3000 }).catch(() => {});
      spins++;
      await pg.waitForTimeout(WAIT_MS);
      const drawn = await pg.evaluate(() => [...document.querySelectorAll('img')]
        .filter(e => e.currentSrc && e.getBoundingClientRect().width > 0)
        .map(e => ({ f: e.currentSrc.split('/').pop().split('?')[0], dev: Math.round(e.getBoundingClientRect().width * (window.devicePixelRatio || 1)) })));
      for (const d of drawn) {
        if (!WIN_FILE.test(d.f)) continue;
        const k = d.f + '@' + d.dev;
        seen.set(k, (seen.get(k) || 0) + 1);
        if (TARGET.test(d.f)) hit = true;
      }
    }
    const list = [...seen].map(([k, n]) => `${k} x${n}`).join(', ') || 'none';
    console.log(`${id} spins ${spins} target ${hit ? 'SEEN' : 'not seen'} (${TARGET}) drawn: ${list}`);
    await ctx.close();
  }
  await b.close();
  srv.close();
});
