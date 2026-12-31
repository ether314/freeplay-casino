// Box of one element (or pseudo-element) across window widths (art lane, queue 573 item 61d): the CSS size a background picture is drawn in, at each width, so a band
// generator can tell whether the box is a step function of the width or follows it. The window is resized in one page (layout does not depend on the density here).
// Usage: SEL='.machine-gem-rush .logo' node tools/ui/box-scan.cjs
// Env: SEL (selector, required), PSEUDO ('::after' reads the pseudo-element's computed width and height), ID (route, default slots), W0/W1/STEP (default 601, 900, 20),
//      H (window height, default 1000), HS (comma list of heights to repeat at, overrides H).
// Prints one line per width and height: `W@H {w, h}`, the element's rect (or the pseudo's computed size) in CSS px; a trailing line says whether the box is the same at every height.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const SEL = process.env.SEL, PSEUDO = process.env.PSEUDO || '', ID = process.env.ID || 'slots';
const W0 = +(process.env.W0 || 601), W1 = +(process.env.W1 || 900), STEP = +(process.env.STEP || 20);
const HS = (process.env.HS || process.env.H || '1000').split(',').map(Number);
if (!SEL) { console.error('SEL is required'); process.exit(2); }
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const rows = {};
  for (const H of HS) {
    const ctx = await b.newContext({ viewport: { width: 700, height: H }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    await pg.goto(`http://127.0.0.1:${srv.address().port}/#/${ID}`, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    for (let W = W0; W <= W1; W += STEP) {
      await pg.setViewportSize({ width: W, height: H });
      await pg.waitForTimeout(250);
      const r = await pg.evaluate(([sel, pseudo]) => {
        const e = document.querySelector(sel);
        if (!e) return null;
        if (pseudo) { const c = getComputedStyle(e, pseudo); return { w: parseFloat(c.width), h: parseFloat(c.height) }; }
        const rc = e.getBoundingClientRect();
        return { w: +rc.width.toFixed(3), h: +rc.height.toFixed(3) };
      }, [SEL, PSEUDO]);
      (rows[W] = rows[W] || {})[H] = r;
      console.log(`${W}@${H} ${JSON.stringify(r)}`);
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  if (HS.length > 1) {
    const same = Object.values(rows).every((byH) => { const v = Object.values(byH).map((x) => JSON.stringify(x)); return v.every((x) => x === v[0]); });
    console.log(same ? 'the box is the same at every height' : 'the box differs with the height');
  }
});
