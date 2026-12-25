// Prints, for each window, the lobby's Boost machine container widths (.art-machine.art-boost) and the lobby's crown and diamond img boxes
// in device pixels, after the lobby is scrolled as machine-draws.cjs scrolls it (art lane, queue 652, 660, 663 item 2). A probe for choosing a
// window that reproduces a copy's band: it reads layout, it does not measure pixels (machine-draws.cjs does that).
// Usage: node tools/playtest/lobby-boxes.cjs            (default windows: 320x568@2, 390x844@2.75, 412x915@2.625, 768x1024@2, 1024x768@1.5, 1280x800@1)
//        WINDOWS=650x460@1.85,700x500@1.85 node tools/playtest/lobby-boxes.cjs   (a comma list of WxH@DPR)
// Units: Boost containers are in CSS px (the unit the container queries in css/scene.css use); img boxes are in device px. Prints one line per window. Exits 0.
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const DEFAULT = '320x568@2,390x844@2.75,412x915@2.625,768x1024@2,1024x768@1.5,1280x800@1';
const WINDOWS = (process.env.WINDOWS || DEFAULT).split(',');
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  for (const view of WINDOWS) {
    const [size, dpr] = view.split('@');
    const [W, H] = size.split('x');
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr });
    const pg = await ctx.newPage();
    await pg.goto(`http://127.0.0.1:${port}/#/`, { waitUntil: 'load' });
    await pg.waitForTimeout(2500);
    for (let y = 0; y < 12; y++) { await pg.mouse.wheel(0, 700); await pg.waitForTimeout(250); }
    await pg.waitForTimeout(800);
    const out = await pg.evaluate(() => ({
      boost: [...document.querySelectorAll('.art-machine.art-boost')].map((el) => Math.round(el.getBoundingClientRect().width)),
      imgs: [...document.querySelectorAll('img.sym3d')].filter((el) => /crown|diamond/.test(el.getAttribute('src') || '')).map((el) => [(el.getAttribute('src') || '').split('/').pop(), Math.round(el.getBoundingClientRect().width * devicePixelRatio)]),
    }));
    console.log(`${view}: Boost containers (CSS px, the unit container queries use) ${JSON.stringify(out.boost)}; crown/diamond img boxes (device px) ${JSON.stringify(out.imgs)}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  process.exit(0);
});
