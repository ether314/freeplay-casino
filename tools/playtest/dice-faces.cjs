// The play screens' die faces (js/dice-faces.js): loads a route that shows .ck-die boxes at 390 px and 3x (WIDTH and HEIGHT set another size), and reports
// each die-face picture's drawn size and every assets/dice/ response with its bytes. It exits 1 when a face is served as a
// PNG (the faces must be the WebP copies, face-N.webp, which tools/assets/dice-webp.py makes).
//
// Usage: node tools/playtest/dice-faces.cjs                 (routes chuckaluck and threefaces, at 390 by 844)
//        ROUTES=chuckaluck,sicbo WIDTH=1920 HEIGHT=1080 node tools/playtest/dice-faces.cjs
// Chuck-a-luck shows its three dice on load; the other routes show their dice after a roll, so a route with no
// .ck-die box at load is reported as "no dice on load" and does not fail the check.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const routes = (process.env.ROUTES || 'chuckaluck,threefaces').split(',');
const width = Number(process.env.WIDTH || 390);
const height = Number(process.env.HEIGHT || 844);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let failed = false;
  for (const id of routes) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const imgs = [];
    page.on('response', async (r) => {
      const u = r.url();
      if (!/assets\/dice\//.test(u)) return;
      const body = await r.body().catch(() => null);
      imgs.push({ path: u.replace(base, ''), status: r.status(), bytes: body ? body.length : -1 });
    });
    await page.goto(`${base}#/${id}`, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const dice = await page.evaluate(() => [...document.querySelectorAll('.ck-die')].map((el) => {
      const img = el.querySelector('img.die-face');
      const box = (img || el).getBoundingClientRect();
      return {
        glyph: el.textContent.trim().slice(0, 4),
        hasImg: !!img,
        src: img ? img.getAttribute('src') : null,
        cssW: Math.round(box.width * 10) / 10,
        natural: img ? img.naturalWidth : null,
      };
    }));
    const pngFaces = dice.filter((d) => d.src && /\.png$/.test(d.src));
    if (pngFaces.length) failed = true;
    console.log(`${id}: ${dice.length} die box(es) on load${dice.length ? '' : ' (no dice on load: roll the game to see its faces)'}`);
    for (const d of dice) console.log(`  box ${d.cssW} CSS px, ${d.hasImg ? `${d.src} natural ${d.natural}` : `no picture (glyph ${JSON.stringify(d.glyph)})`}`);
    for (const i of imgs) console.log(`  ${i.status} ${i.path} ${i.bytes} bytes`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? 'FAIL: a die face is served as a PNG (js/dice-faces.js must use face-N.webp)' : 'ok: every die face is a WebP');
  process.exit(failed ? 1 : 0);
});
