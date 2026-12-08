// Lists the Gem Rush title plaques (.plaque under .machine-gem-rush): each plaque's box at the page's device size, its computed border-image
// source and slice, and its border width. Skeleton for queue 631 item 1 (art lane): it prints facts only, no dB yet. A plaque is a CSS
// border-image, not an img or a background, so machine-draws.cjs does not measure it; the dB reading comes in a later item.
// Usage: node tools/playtest/plaque-draws.cjs
// Env: ROUTE (route id; default 'slots'), VIEW (WxH@DPR; default '390x844@2').
// Exits 1 if the page errors or no plaque is found.
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const ROUTE = process.env.ROUTE || 'slots';
const VIEW = process.env.VIEW || '390x844@2';
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const [size, dpr] = VIEW.split('@');
  const [W, H] = size.split('x');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(`http://127.0.0.1:${port}/#/${ROUTE}`, { waitUntil: 'load' });
  await pg.waitForTimeout(4000);
  const plaques = await pg.evaluate(() => [...document.querySelectorAll('.machine-gem-rush .plaque')].map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      box: [Math.round(r.width * devicePixelRatio), Math.round(r.height * devicePixelRatio)],
      source: cs.borderImageSource,
      slice: cs.borderImageSlice,
      border: cs.borderTopWidth,
      visible: r.width > 0 && r.height > 0,
    };
  }));
  await b.close();
  srv.close();
  for (const p of plaques) console.log(`plaque ${ROUTE} ${VIEW}: box ${p.box[0]}x${p.box[1]} px, border ${p.border}, slice ${p.slice}, source ${p.source}${p.visible ? '' : ' (not drawn)'}`);
  for (const e of errors) console.log(`page error: ${e}`);
  if (!plaques.length) { console.log(`no .plaque under .machine-gem-rush on ${ROUTE}`); process.exit(1); }
  process.exit(errors.length ? 1 : 0);
});
