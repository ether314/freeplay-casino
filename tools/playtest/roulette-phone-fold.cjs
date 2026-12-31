// Roulette on tall phones: the wheel and the first row of the number board must clear the sticky bet dock on first view (UI lane, item
// casino-roulette-phone-fold-on-tall-phones). Covers the phone band 701 to 900 px tall that UI-L527-1 and UI-L528-1 did not reach.
//
// Usage: node tools/playtest/roulette-phone-fold.cjs [--viewports 390x844,360x780] [--ids roulette,rouletteboost]   (from the repo root)
// For each route and viewport it prints the wheel's bottom, the first number row, the dock's top and the dock's height and zoom. It exits 1 when
// the wheel reaches below the dock's top edge; when the whole first number row sits under the dock at the reference phones (390 by 844 and
// 360 by 780) or anywhere in the phone band 341 to 380 px wide and 701 to 820 px tall; and when the band's game is zoomed (the band lays out at
// 1x, no zoom). At 360 by 780 the dock was 260 px tall and covered the first row (593 to 641 against a dock top of 520) until UI-L531-1 zoomed it.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const VIEWPORTS = arg('--viewports', '390x844,360x780,341x701,341x820,375x812,380x701,380x820').split(',').map((s) => s.split('x').map(Number));
const IDS = arg('--ids', 'roulette,rouletteboost').split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});

const MEASURE = `(() => {
  const vis = (e) => e && e.getBoundingClientRect().height > 0;
  const game = document.querySelector('.game.roulette, .game.rouletteboost');
  if (!game) return null;
  const dock = game.querySelector('.bj-panel');
  const wheel = game.querySelector('.wheel-wrap.is3d');
  const spots = [...game.querySelectorAll('.rt-grid .spot')].filter(vis).map((e) => e.getBoundingClientRect());
  if (!dock || !spots.length) return null;
  const top = Math.min(...spots.map((r) => r.top));
  const firstRow = spots.filter((r) => Math.abs(r.top - top) < 2);
  const dockStyle = getComputedStyle(dock);
  return {
    dockTop: Math.round(dock.getBoundingClientRect().top),
    dockPos: dockStyle.position,
    wheelBottom: wheel && vis(wheel) ? Math.round(wheel.getBoundingClientRect().bottom) : null,
    rowBottom: Math.round(Math.max(...firstRow.map((r) => r.bottom))),
    rowTop: Math.round(top),
    wheelTop: wheel && vis(wheel) ? Math.round(wheel.getBoundingClientRect().top) : null,
    gridBottom: Math.round(Math.max(...spots.map((r) => r.bottom))),
    dockHeight: Math.round(dock.getBoundingClientRect().height),
    chipsHeight: Math.round((dock.querySelector('.chips') || dock).getBoundingClientRect().height),
    betLineHeight: Math.round((dock.querySelector('.bet-line') || dock).getBoundingClientRect().height),
    zoom: parseFloat(getComputedStyle(game).zoom) || 1,
  };
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  let bad = 0, checked = 0;
  for (const [w, h] of VIEWPORTS) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    for (const id of IDS) {
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(800);
      const m = await pg.evaluate(MEASURE);
      if (!m) { console.log(`SKIP ${id} at ${w}x${h}: no roulette table found`); continue; }
      checked++;
      const wheelBad = m.wheelBottom !== null && m.wheelBottom > m.dockTop;
      const inBand = w >= 341 && w <= 380 && h >= 701 && h <= 820;
      const rowBad = ((w === 390 && h === 844) || (w === 360 && h === 780) || inBand) && m.rowBottom > m.dockTop;
      const zoomBad = inBand && m.zoom !== 1;
      const tag = wheelBad || rowBad || zoomBad ? 'COVER' : 'ok   ';
      if (wheelBad || rowBad || zoomBad) bad++;
      console.log(`${tag} ${id.padEnd(16)} ${w}x${h}  dock top ${m.dockTop}  dock height ${m.dockHeight} (chips ${m.chipsHeight}, bet line ${m.betLineHeight})  zoom ${m.zoom}  wheel bottom ${m.wheelBottom}  first row ${m.rowTop}-${m.rowBottom}  wheel top ${m.wheelTop}  board bottom ${m.gridBottom}`);
    }
    await pg.close();
  }
  await b.close();
  srv.close();
  console.log(`roulette-phone-fold: ${checked} route(s) checked, ${bad} covered`);
  process.exit(bad > 0 || checked === 0 ? 1 : 0);
})();
