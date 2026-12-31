// Checks that no in-flow control of a game is hidden under a bottom-pinned sticky or fixed dock when the screen loads (at rest,
// scroll 0). This is the bug class sticky-dock-covers-controls: a sticky bottom bet dock sits over the game's own controls (Bet,
// Deal, Spin, Roll, the mine-count buttons) on a short phone window, so they cannot be seen or tapped until the page is scrolled.
// The sibling check tools/ui/sticky-cover.cjs covers the game's picture; this one covers its controls.
//
// For each route and viewport: a dock is an element whose computed position is sticky or fixed and whose bottom edge sits on the
// viewport's bottom edge (within 2 px), that is at most half the viewport high, and that is not a modal. A control is a visible
// button, [role=button], input, select, textarea or link inside .game that has no pinned ancestor of its own (it is in flow). Its centre
// is hit-tested with elementFromPoint; the control is covered when the element at that point is inside a dock that does not
// contain the control. A control whose centre is below the fold is not judged: it is reached by scrolling, not hidden at rest.
//
// Usage: node tools/ui/sticky-dock-controls.cjs [--viewports 320x568] [--ids a,b] [--report FILE] [--css CSS]
//   --viewports  comma list of WxH, default 320x568 (the short phone where the class was seen)
//   --ids        limits the run to those routes ('lobby' is the empty route); without it, every route from audit.cjs list
//   --css        adds a stylesheet to every page: a rule that pins a dock, to prove the check fires
// Prints one COVER row per covered control and a summary line. Exits 1 when any row is printed, 0 otherwise.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const VIEWPORTS = (arg('--viewports') || '320x568').split(',').map((v) => { const [w, h] = v.split('x').map(Number); return { width: w, height: h }; });
const REPORT = arg('--report');
const EXTRA_CSS = arg('--css');
const ids = arg('--ids')
  ? arg('--ids').split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim())).filter((s, i, a) => a.indexOf(s) === i)
  : execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let screens = 0, judged = 0;
  for (const vp of VIEWPORTS) {
    for (const id of ids) {
      // a fresh page per route, so one route's tall elements do not carry into the next
      const pg = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
      if (EXTRA_CSS) await pg.addInitScript((css) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }), EXTRA_CSS);
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(1200);
      const res = await pg.evaluate(() => {
        const H = innerHeight, W = innerWidth;
        const pinned = (e) => { const p = getComputedStyle(e).position; return p === 'sticky' || p === 'fixed'; };
        const onBottom = (r) => r.height > 0 && Math.abs(r.bottom - H) <= 2 && r.height <= H / 2;
        // docks: bottom-pinned sticky or fixed elements that are not a modal
        const docks = [...document.querySelectorAll('body *')].filter((e) => {
          if (!pinned(e) || e.closest('.modal-backdrop, .modal, [role=dialog], dialog')) return false;
          const r = e.getBoundingClientRect();
          return getComputedStyle(e).display !== 'none' && onBottom(r);
        });
        const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.value || e.id || e.className || e.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 30) || e.tagName;
        const cls = (e) => (typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '').trim().slice(0, 30) || e.tagName;
        const controls = [...document.querySelectorAll('.game button, .game [role=button], .game input, .game select, .game textarea, .game a[href]')].filter((e) => {
          const cs = getComputedStyle(e), r = e.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0 || r.height <= 0) return false;
          for (let p = e.parentElement; p; p = p.parentElement) if (pinned(p)) return false; // not in flow
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          return cx >= 0 && cy >= 0 && cx < W && cy < H; // centre at rest, in the viewport
        });
        const out = [];
        for (const c of controls) {
          const r = c.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!hit) continue;
          const dock = docks.find((d) => d.contains(hit) && !d.contains(c));
          if (dock) out.push({ control: label(c), dock: cls(dock) });
        }
        return { controls: controls.length, docks: docks.length, out };
      });
      screens++; judged += res.controls;
      for (const o of res.out) rows.push(`${id || 'lobby'} ${vp.width}x${vp.height}  ${o.control} is covered by ${o.dock}`);
      await pg.close();
    }
  }
  const text = rows.length ? rows.join('\n') : 'no bottom-pinned dock covers an in-flow control at rest';
  console.log(text);
  console.log(`screens ${screens} at ${VIEWPORTS.map((v) => `${v.width}x${v.height}`).join(', ')}; controls judged ${judged}; covers ${rows.length}`);
  if (REPORT) fs.writeFileSync(REPORT, text + '\nDONE\n');
  await b.close(); srv.close();
  process.exit(rows.length ? 1 : 0);
})();
