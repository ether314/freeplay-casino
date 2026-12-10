// Counts the visible text on every game screen at 390 px that is set below 11 px: the elements whose own text
// is visible, and that are not aria-hidden or visually hidden. It prints the total, the routes with the most,
// and the shared classes that account for them, so a fix can go to one rule in css/app.css.
// Usage: node tools/ui/small-text.cjs [--below 11] [--width 390] [--height 844] [--list]  (--list prints every element: route, class, parent class, size, text)
// A measurement: it exits 0, and the count is written in the lane notes before and after any change.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const HEIGHT = Number((process.argv.includes('--height') && process.argv[process.argv.indexOf('--height') + 1]) || 844);
const WIDTH = Number((process.argv.includes('--width') && process.argv[process.argv.indexOf('--width') + 1]) || 390);
// --seed-recent (set 1682): the lobby's Recently played chips render, as in overlap-check.
const BELOW = Number((process.argv.includes('--below') && process.argv[process.argv.indexOf('--below') + 1]) || 11);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
// --ids a,b limits the run to those routes ('lobby' is the empty route); without it, every route
// the lobby ('') is measured too: it was missing from this list before, so its small text was never counted
const ALL_IDS = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean); ALL_IDS.unshift(''); for (const extra of ['progress', 'arcade', 'play-money']) if (!ALL_IDS.includes(extra)) ALL_IDS.push(extra); // UI-W429-2: these pages are not in audit.cjs list
const ids = process.argv.includes('--ids')
  ? process.argv[process.argv.indexOf('--ids') + 1].split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim())).filter((s) => s !== undefined)
  : ALL_IDS;

// Page code: the small visible text elements, as [class, text, size] triples.
const SMALL = `((below) => {
  const out = [];
  const hidden = (e) => e.closest('[aria-hidden="true"]') || (e.classList && e.classList.contains('sr'));
  for (const e of document.querySelectorAll('body *')) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    // SVG elements have no offsetParent (undefined, not null), so they are tested by their boxes instead
    const isSvg = e instanceof SVGElement;
    if (!isSvg && e.offsetParent === null) continue;
    if (e.getBoundingClientRect().height === 0) continue;
    if (hidden(e)) continue;
    // an SVG label is drawn at its font size times the screen scale of its box, not at its size in SVG units
    const ctm = isSvg && e.getScreenCTM ? e.getScreenCTM() : null;
    const scale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
    // an HTML text is drawn at its font size times the CSS zoom of its ancestors: getComputedStyle keeps the unzoomed size, so a zoomed short-desktop
    // screen (css/girls.css, css/sins.css, css/marbles.css, css/crash.css, css/bonus.css, css/scene.css) would read as its CSS size (art lane, round 127)
    let zoom = 1;
    if (!isSvg) for (let a = e; a; a = a.parentElement) { const q = parseFloat(getComputedStyle(a).zoom); if (q && q !== 1) zoom *= q; }
    const size = parseFloat(getComputedStyle(e).fontSize) * (isSvg ? scale : zoom);
    // a text set to font-size 0 is drawn as nothing (a closed Pick a Box cell hides its '?' this way, so its gift-box picture shows, css/scratch.css): not visible text
    if (size === 0) continue;
    if (size < below) {
      const owner = (el) => (el && (String(el.getAttribute && el.getAttribute('class') || '').split(' ')[0] || (el.tagName || '').toLowerCase())).slice(0, 30);
      out.push({ cls: String(e.getAttribute('class') || e.tagName.toLowerCase()).split(' ')[0].slice(0, 30), parent: owner(e.parentElement), text: own.slice(0, 30), size, css: parseFloat(getComputedStyle(e).fontSize), zoom: isSvg ? 1 : zoom });
    }
  }
  return out;
})(${BELOW})`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    // UI-L486-1: a fresh browser context per route. A shared context kept localStorage between routes, and a worker's page kept its
    // in-page state, so a route's count depended on the routes before it (the roulette wheel's labels showed on one sweep and not alone).
    while (next < ids.length) {
      const id = ids[next++];
      const ctx = await b.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
      const pg = await ctx.newPage();
      // set 1682: --seed-recent stores four game ids in freeplay.recent before each page's scripts run, so the lobby's Recently played chips render.
      if (process.argv.includes('--seed-recent')) await ctx.addInitScript(() => { try { localStorage.setItem('freeplay.recent', JSON.stringify(['packrip', 'keno', 'dice', 'slots'])); } catch (e) { /* private window */ } });
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      // UI-L486-1: 1.2 s, not 0.4 s. The 3D wheel replaces the 2D one after the page loads; at 0.4 s, under six workers, the 2D labels
      // (9.2 units) were still drawn and were counted (the roulette and rouletteboost counts)
      await pg.waitForTimeout(1200);
      // UI-L505-1: a roulette route swaps its 2D wheel (svg.wheel) for the 3D one after load; under six workers the swap can land after the
      // fixed wait, and the 2D labels (11 px, hidden) were counted. Wait until no 2D wheel is shown (5 s at most, then measure as before).
      await pg.waitForFunction(() => { const w = document.querySelector('svg.wheel'); return !w || getComputedStyle(w).display === 'none'; }, null, { timeout: 5000 }).catch(() => {});
      rows.push({ id, items: await pg.evaluate(SMALL) });
      await ctx.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  const byClass = new Map();
  let total = 0;
  for (const { items } of rows) {
    for (const it of items) {
      total++;
      const k = `${it.cls} in ${it.parent} ${it.size.toFixed(1)}px`;
      byClass.set(k, (byClass.get(k) || 0) + 1);
    }
  }
  if (process.argv.includes('--list')) {
    for (const r of rows) for (const it of r.items) console.log(`LIST ${r.id.padEnd(20)} ${it.cls.padEnd(14)} in ${it.parent.padEnd(18)} ${it.size.toFixed(1).padStart(5)}px (css ${it.css.toFixed(1)} x zoom ${it.zoom.toFixed(2)}) ${JSON.stringify(it.text)}`);
  }
  const worst = rows.filter((r) => r.items.length).sort((a, b2) => b2.items.length - a.items.length).slice(0, 8);
  console.log(`text elements under ${BELOW}px at ${WIDTH} px: ${total} across ${rows.filter((r) => r.items.length).length} of ${ids.length} routes`);
  const cssSmall = rows.reduce((n, r) => n + r.items.filter((it) => it.css < BELOW).length, 0);
  const cssRoutes = rows.filter((r) => r.items.some((it) => it.css < BELOW)).length;
  console.log(`CSS-size under ${BELOW}px (zoom not counted): ${cssSmall} across ${cssRoutes} of ${ids.length} routes`);
  console.log('routes with the most: ' + worst.map((r) => `${r.id} (${r.items.length})`).join(', '));
  console.log('classes and sizes: ' + [...byClass.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} x${n}`).join('; '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
