// Finds raster images that are drawn soft (stretched past their pixels) or far bigger than the screen needs.
//
// Every route is loaded at 390 px wide with a device pixel ratio of 2 (a typical phone) and every `<img>` that decoded is measured: the pixels it has against the device pixels it covers. SVG is skipped,
// because a vector is sharp at any size. For a raster the ratio is natural width / (drawn width x 2):
//   under 0.9   soft: the screen shows more pixels than the file has (a blurry sprite or portrait)
//   over 4      heavy: the file has more than four times the pixels the screen can show, so most of the bytes are wasted (a 384 px sprite drawn at 40 px)
// Images that are not shown (hidden, 0 px) are skipped, and so are CSS backgrounds, which this does not see. Every visible `<canvas>` is measured as well (the games that draw themselves and the WebGL scenes): backing-store width / (CSS width x ratio),
// SOFT under 0.9 the same way; the ambient dust canvas is skipped.
// Exit code 1 if an image or a canvas is soft. Heavy images are listed with their file size but do not fail the run, since a sprite shared by a 40 px chip and a 200 px hero is correctly sized for the hero.
//
// Usage: node tools/assets/check-sharpness.cjs [--dpr=2] [--width=390] [--jobs=3] [--json] [--all] [routeId ...]      (the id - is the lobby; no ids: the lobby and every route linked from it)
// --all also prints every raster image it measured, with its smallest and largest ratio. Run it from the repo root. Needs Playwright with Chromium. About 3 minutes for all routes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const dpr = +flag('dpr', 2);
const width = +flag('width', 390);
const jobs = +flag('jobs', 3);
const asJson = args.includes('--json');
const given = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));
const SOFT = 0.9, HEAVY = 4;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = given;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const canvasSeen = new Map();
  const seen = new Map(); // src -> { natural, worst ratio, best ratio, drawn, routes:Set }
  let next = 0;
  const worker = async () => {
    while (next < routes.length) {
      const id = routes[next++];
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: dpr });
      const page = await ctx.newPage();
      await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
      await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(1200);
      // `naturalWidth` of an image chosen from a `srcset` with width descriptors is the file's width divided by its density, not its pixels: load the chosen file on its own to count the pixels it really has
      const imgs = await page.evaluate(async () => {
        const out = [];
        const real = new Map();
        for (const i of [...document.images].filter((x) => x.complete && x.naturalWidth)) {
          const r = i.getBoundingClientRect();
          const cs = getComputedStyle(i);
          if (!real.has(i.currentSrc)) {
            const t = new Image();
            t.src = i.currentSrc;
            await t.decode().catch(() => {});
            real.set(i.currentSrc, [t.naturalWidth || i.naturalWidth, t.naturalHeight || i.naturalHeight]);
          }
          const [nw, nh] = real.get(i.currentSrc);
          out.push({ src: new URL(i.currentSrc).pathname, nw, nh, w: r.width, h: r.height, fit: cs.objectFit, vis: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' });
        }
        return out;
      });
      // canvases (the games that draw themselves, and the WebGL scenes): the backing store against the device pixels the box covers
      const canvases = await page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => {
        const r = c.getBoundingClientRect();
        const st = getComputedStyle(c);
        return { name: 'canvas.' + (c.className || '(no class)').toString().trim().replace(/\s+/g, '.'), w: c.width, h: c.height, cw: r.width, ch: r.height, vis: r.width > 8 && r.height > 8 && st.visibility !== 'hidden' && st.display !== 'none' };
      }));
      for (const c of canvases) {
        if (!c.vis || c.name.includes('ambient')) continue; // the ambient dust layer is deliberately cheap
        const ratio = c.w / (c.cw * dpr);
        const key = `${c.name} ${c.w}x${c.h} drawn ${Math.round(c.cw)}x${Math.round(c.ch)} on ${id || '(lobby)'}`;
        canvasSeen.set(key, { name: c.name, route: id || '(lobby)', store: `${c.w}x${c.h}`, drawn: `${Math.round(c.cw)}x${Math.round(c.ch)}`, ratio: +ratio.toFixed(2) });
      }
      for (const i of imgs) {
        if (!i.vis || i.src.endsWith('.svg')) continue;
        // with object-fit contain or scale-down the picture fills the box along one axis only: use the axis that limits it
        const scale = i.fit === 'cover' ? Math.max(i.w / i.nw, i.h / i.nh) : (i.fit === 'fill' || !i.fit) ? i.w / i.nw : Math.min(i.w / i.nw, i.h / i.nh);
        if (!isFinite(scale) || scale <= 0 || i.w < 4) continue;
        const ratio = 1 / (scale * dpr); // natural pixels per device pixel covered
        const k = i.src;
        const e = seen.get(k) || { natural: `${i.nw}x${i.nh}`, worst: Infinity, best: 0, drawn: '', routes: new Set(), bytes: 0 };
        if (ratio < e.worst) { e.worst = ratio; e.worstDrawn = `${Math.round(i.w)}x${Math.round(i.h)}`; e.worstRoute = id || '(lobby)'; }
        if (ratio > e.best) { e.best = ratio; e.bestDrawn = `${Math.round(i.w)}x${Math.round(i.h)}`; }
        e.routes.add(id || '(lobby)');
        seen.set(k, e);
      }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, routes.length) }, worker));
  await browser.close();
  server.close();

  const rows = [...seen.entries()].map(([src, e]) => {
    let bytes = 0;
    try { bytes = fs.statSync(path.join(process.cwd(), src)).size; } catch (x) { /* not on disk */ }
    return { src: src.slice(1), natural: e.natural, worstRatio: +e.worst.toFixed(2), worstDrawn: e.worstDrawn, worstRoute: e.worstRoute, bestRatio: +e.best.toFixed(2), bestDrawn: e.bestDrawn, routes: e.routes.size, bytes };
  });
  if (args.includes('--all')) for (const r of rows.sort((a, b) => a.worstRatio - b.worstRatio)) console.log(`       ${r.src}  ${r.natural} px, smallest ratio ${r.worstRatio} (drawn ${r.worstDrawn} on ${r.worstRoute}), largest ${r.bestRatio} (drawn ${r.bestDrawn}), ${r.routes} route(s)`);
  const canvasRows = [...canvasSeen.values()].sort((a, b) => a.ratio - b.ratio);
  const softCanvas = canvasRows.filter((r) => r.ratio < SOFT);
  const soft = rows.filter((r) => r.worstRatio < SOFT).sort((a, b) => a.worstRatio - b.worstRatio);
  // heavy means the LARGEST draw of the file still uses under a quarter of its pixels
  const heavy = rows.filter((r) => r.bestRatio > HEAVY).sort((a, b) => b.bytes - a.bytes);
  if (asJson) { console.log(JSON.stringify({ routes: routes.length, images: rows.length, soft, heavy, canvases: canvasRows.length, softCanvas })); process.exitCode = soft.length || softCanvas.length ? 1 : 0; return; }
  console.log(`${rows.length} raster image(s) on ${routes.length} route(s) at ${width} px, device pixel ratio ${dpr}`);
  for (const r of soft) console.log(`SOFT   ${r.src}  ${r.natural} px drawn at ${r.worstDrawn} on ${r.worstRoute}: ${r.worstRatio} file pixels per screen pixel (under ${SOFT})`);
  for (const r of heavy) console.log(`HEAVY  ${r.src}  ${r.natural} px, ${(r.bytes / 1024).toFixed(0)} KB, never drawn above ${r.bestDrawn}: ${r.bestRatio} file pixels per screen pixel at its largest (over ${HEAVY}), on ${r.routes} route(s)`);
  if (args.includes('--all')) for (const r of canvasRows) console.log(`       ${r.name} ${r.store} px drawn at ${r.drawn} on ${r.route}: ${r.ratio} backing pixels per screen pixel`);
  for (const r of softCanvas) console.log(`SOFT   ${r.name}  backing store ${r.store} drawn at ${r.drawn} on ${r.route}: ${r.ratio} backing pixels per screen pixel (under ${SOFT})`);
  console.log(`${canvasRows.length} canvas(es) measured`);
  console.log(soft.length || softCanvas.length ? `${soft.length} soft raster image(s), ${softCanvas.length} soft canvas(es)` : `no soft raster images or canvases${heavy.length ? `; ${heavy.length} heavy (listed above, not a failure)` : ''}`);
  process.exitCode = soft.length || softCanvas.length ? 1 : 0;
});
