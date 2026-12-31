// Reads each Gem Rush title plaque (.plaque under .machine-gem-rush) against its copy's own reference (queue 631 item 1, queue 637 item 1, art lane).
// A plaque is a CSS border-image, so machine-draws.cjs cannot measure it. For each plaque the page draws, the copy it loads (its computed
// border-image source and slice) is nine-sliced to the plaque's device box with the computed border, next to the 480 px master
// (assets/machine/gemrush-plaque.png) resized to the copy's own size and nine-sliced the same way. The border ring is compared; only ring pixels
// where both are opaque count, so the page background does not. Measured on 2026-12-08 (queue 637 item 1), the reference cannot be the 480 master
// nine-sliced to the box: a one-step resample of the master reads 29 to 33 dB against that, so no band copy could pass; the copy-sized master is
// the control, and a lossless copy reads at its own resample. A screenshot was rejected: the element also holds the gem bezels and page layers (18 to 19 dB).
// Prints one line per plaque; the adoption floor is 42 dB.
// Usage: node tools/playtest/plaque-draws.cjs
// Env: ROUTE (route id; default 'slots'), VIEW (WxH@DPR; default '390x844@2'), COPY (a file to compare in place of the page's copy: the lossy-copy guard).
// Exits 1 if the page errors, no plaque is found, or a plaque reads under 42 dB.
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync, spawnSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const MASTER = path.join(ROOT, 'assets', 'machine', 'gemrush-plaque.png');
const MASTER_BOOST = path.join(ROOT, 'assets', 'machine', 'gemrush-plaque-boost.webp');  // the Boost plate has no PNG master: its lossy webp is the reference (queue 638 item 2)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const ROUTE = process.env.ROUTE || 'slots';
const VIEW = process.env.VIEW || '390x844@2';
const PY = `
import sys, math, numpy as np
from PIL import Image
copy, copy_slice, master, W, H, b = sys.argv[1], float(sys.argv[2]), sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
def nine(im, S):
    S = int(round(S)); out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    xs = [(0, S, 0, b), (S, im.width - S, b, W - b), (im.width - S, im.width, W - b, W)]
    ys = [(0, S, 0, b), (S, im.height - S, b, H - b), (im.height - S, im.height, H - b, H)]
    for sx0, sx1, dx0, dx1 in xs:
        for sy0, sy1, dy0, dy1 in ys:
            if dx1 - dx0 <= 0 or dy1 - dy0 <= 0: continue
            out.paste(im.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.LANCZOS), (dx0, dy0))
    return np.asarray(out).astype(float)
c_im = Image.open(copy).convert('RGBA')
m_im = Image.open(master).convert('RGBA')
control = m_im.resize(c_im.size, Image.LANCZOS)
c = nine(c_im, copy_slice); t = nine(control, copy_slice)
ring = np.zeros((H, W), bool); ring[:b, :] = True; ring[H - b:, :] = True; ring[:, :b] = True; ring[:, W - b:] = True
mask = ring & (t[..., 3] >= 255) & (c[..., 3] >= 255)
d = c[..., :3][mask] - t[..., :3][mask]
mse = float(np.mean(d ** 2))
print(99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse), int(mask.sum()))
`;

const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});

srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const [size, dpr] = VIEW.split('@');
  const [W, H] = size.split('x');
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(`http://127.0.0.1:${port}/#/${ROUTE}`, { waitUntil: 'load' });
  await pg.waitForTimeout(4000);
  const plaques = await pg.evaluate(() => [...document.querySelectorAll('.machine-gem-rush .plaque')].map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { w: r.width, h: r.height, src: cs.borderImageSource, slice: parseFloat(cs.borderImageSlice), border: parseFloat(cs.borderTopWidth) };
  }));
  await b.close();
  srv.close();
  for (const e of errors) console.log(`page error: ${e}`);
  if (!plaques.length) { console.log(`no .plaque under .machine-gem-rush on ${ROUTE}`); process.exit(1); }
  let bad = 0;
  for (let i = 0; i < plaques.length; i++) {
    const p = plaques[i];
    const url = (p.src.match(/url\("?([^")]+)"?\)/) || [])[1] || '';
    // COPY (test hook, queue 638 item 3): compare this file in place of the page's copy; the page is not changed
    const file = process.env.COPY || path.join(ROOT, new URL(url).pathname);
    const W2 = Math.round(p.w * +dpr), H2 = Math.round(p.h * +dpr), B2 = Math.round(p.border * +dpr);
    const master = /plaque-boost/.test(path.basename(file)) ? MASTER_BOOST : MASTER;
    const r = spawnSync('python3', ['-I', '-c', PY, file, String(p.slice), master, String(W2), String(H2), String(B2)], { encoding: 'utf8' });
    if (r.status !== 0) { console.log(`plaque ${i}: python failed: ${r.stderr.trim().split('\n').pop()}`); bad++; continue; }
    const [db, n] = r.stdout.trim().split(/\s+/).map(Number);
    if (db < 42) bad++;
    console.log(`plaque ${i} ${ROUTE} ${VIEW}: ${db.toFixed(2)} dB over ${n} ring pixels, box ${W2}x${H2} px, border ${B2} px, copy ${path.basename(file)} slice ${p.slice}${db < 42 ? ' (UNDER 42)' : ''}`);
  }
  process.exit(errors.length || bad ? 1 : 0);
});
