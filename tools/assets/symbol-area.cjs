// Counts the drawn (opaque) pixels of each named symbol SVG on a 200x200 canvas (art lane, queue 118 b).
// Usage: node tools/assets/symbol-area.cjs seven crown cherry-fruit
// A name with a dot is taken as a path under assets/symbols (e.g. ../dice/die-6-192.webp) for raster art.
// Renders each file from the repo's assets/symbols folder, served from the same origin so the canvas is readable.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const names = process.argv.slice(2);
if (!names.length) { console.error('name one or more symbols, e.g. seven crown cherry-fruit'); process.exit(2); }
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/__area') {
    const f = u.searchParams.get('f');
    const src = f.includes('.') ? '/assets/' + f.replace(/\.\.\//g, '').replace(/^\//, '') : '/assets/symbols/' + f.replace(/[^a-z0-9-]/gi, '') + '.svg';
    r.writeHead(200, { 'content-type': 'text/html' });
    r.end(`<html><body style="margin:0"><canvas id=c width=200 height=200></canvas><script>const im=new Image();im.onload=()=>{document.getElementById('c').getContext('2d').drawImage(im,0,0,200,200);window.done=1;};im.src='${src}';</script></body></html>`);
    return;
  }
  const p = path.join(ROOT, decodeURIComponent(u.pathname));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.svg') ? 'image/svg+xml' : 'text/html' }); r.end(d); });
});

(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch();
  const pg = await b.newPage();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const rows = [];
  for (const f of names) {
    await pg.goto(`${base}/__area?f=${encodeURIComponent(f)}`);
    await pg.waitForFunction(() => window.done === 1, null, { timeout: 15000 });
    const n = await pg.evaluate(() => {
      const d = document.getElementById('c').getContext('2d').getImageData(0, 0, 200, 200).data;
      let c = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) c++; return c;
    });
    rows.push([f, n]);
  }
  const mean = rows.reduce((s, [, n]) => s + n, 0) / rows.length;
  for (const [f, n] of rows) console.log(`${f}  ${n} px  ${((n / mean - 1) * 100).toFixed(1)}% from the mean of ${Math.round(mean)}`);
  await b.close();
  srv.close();
})().catch((e) => { console.error(e); process.exitCode = 2; });
