// Screenshot one screen at a size and density, as a person would see it (art lane). Prints the page errors.
// Usage: node tools/playtest/art-shot.cjs <width> <height> <dpr> <route or ""> <out.png> [scrollY in CSS px, or a CSS selector to bring into view]
//   route "" is the lobby; a route id such as "slots" or "lust" opens that screen. Serves the repo itself, on a free port.
// Measurement only: it writes the one PNG named, and nothing in the repo.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
const [W, H, DPR, ROUTE, OUT, SCROLL] = process.argv.slice(2);
if (!OUT) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 4).join('\n')); process.exit(2); }
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +DPR });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/#/${ROUTE}`, { waitUntil: 'load' });
  await pg.waitForTimeout(3500);
  if (SCROLL && !isNaN(+SCROLL)) { await pg.evaluate(y => window.scrollTo(0, y), +SCROLL); await pg.waitForTimeout(800); }
  else if (SCROLL) { await pg.evaluate(sel => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ block: 'center' }); }, SCROLL); await pg.waitForTimeout(800); }
  await pg.screenshot({ path: OUT });
  console.log('page errors:', errs.length ? errs.join(' | ') : 'none');
  await b.close(); srv.close();
});
