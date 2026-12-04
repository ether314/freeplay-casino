// Finds a game's sticky or fixed panel (the bet bar or bet panel that pins to the viewport's bottom) covering its main picture
// (the wheel, the board, the table, the reels) when the screen loads. A short phone (568 px tall) can hide the whole picture
// behind the pinned panel, as the Roulette wheel was hidden at 320 by 568 (UI lane, set 498).
// Usage: node tools/ui/sticky-cover.cjs [--viewports 320x568,390x568] [--ids a,b] [--report FILE] [--css CSS]
// For each route and viewport: the panel's box is intersected with each visible picture's box; a cover above 20% of the picture's
// visible area is printed. Exits 1 when any row is printed; exit 0 means every picture shows at least 80% clear of pinned panels.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const VIEWPORTS = (arg('--viewports') || '320x568,390x568').split(',').map((v) => { const [w, h] = v.split('x').map(Number); return { width: w, height: h }; });
const REPORT = arg('--report');
// --css CSS adds a stylesheet to every page: a control that restores a pinned rule, to prove the check fires
const EXTRA_CSS = arg('--css');
const ids = arg('--ids')
  ? arg('--ids').split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim()))
  : execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
// the picture selectors: the game's main visual, in the order a player's eye meets them
const PICTURES = '.game .wheel-wrap, .game .kn-board, .game .mn-screen, .game .bac-table, .game .bac-felt, .game .dice-table, .game .slot-machine, .game .reels, .game canvas';

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let screens = 0;
  for (const vp of VIEWPORTS) {
    for (const id of ids) {
      // a fresh page per route, as in landscape-check.cjs (a reused page keeps the last route's tall elements)
      const pg = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
      if (EXTRA_CSS) await pg.addInitScript((css) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }), EXTRA_CSS);
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(1200);
      const res = await pg.evaluate((sel) => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, a: r.width * r.height }; };
        const clip = (r) => ({ l: Math.max(r.l, 0), t: Math.max(r.t, 0), r: Math.min(r.r, innerWidth), b: Math.min(r.b, innerHeight) });
        const area = (r) => Math.max(0, r.r - r.l) * Math.max(0, r.b - r.t);
        const panels = [...document.querySelectorAll('.game *')].filter((e) => {
          if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false;
          const p = getComputedStyle(e).position; return p === 'sticky' || p === 'fixed';
        }).map((e) => ({ cls: String(e.className).slice(0, 30), r: clip(vis(e)) })).filter((p) => area(p.r) > 0);
        const pics = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || e.tagName === 'canvas')
          .map((e) => ({ cls: (e.className && e.className.baseVal !== undefined ? e.className.baseVal : String(e.className)).slice(0, 30) || e.tagName, r: clip(vis(e)) })).filter((p) => area(p.r) > 0);
        const out = [];
        for (const pic of pics) {
          const pa = area(pic.r);
          for (const pn of panels) {
            const ov = { l: Math.max(pic.r.l, pn.r.l), t: Math.max(pic.r.t, pn.r.t), r: Math.min(pic.r.r, pn.r.r), b: Math.min(pic.r.b, pn.r.b) };
            const oa = area(ov);
            if (oa > 0 && oa / pa > 0.2) out.push({ pic: pic.cls, panel: pn.cls, pct: Math.round((oa / pa) * 100), px: Math.round(oa) });
          }
        }
        return { pictures: pics.length, panels: panels.length, out };
      }, PICTURES);
      screens++;
      for (const o of res.out) rows.push(`${id || 'lobby'} ${vp.width}x${vp.height}  ${o.panel} covers ${o.pic} ${o.pct}% (${o.px} px)`);
      await pg.close();
    }
  }
  const text = rows.length ? rows.join('\n') : 'no pinned panel covers a picture';
  console.log(text);
  console.log(`screens ${screens} at ${VIEWPORTS.map((v) => `${v.width}x${v.height}`).join(', ')}; covers ${rows.length}`);
  if (REPORT) fs.writeFileSync(REPORT, text + '\nDONE\n');
  await b.close(); srv.close();
  process.exit(rows.length ? 1 : 0);
})();
