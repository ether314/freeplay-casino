// Checks that no in-flow control of a game is hidden under a bottom-pinned sticky or fixed dock when the screen loads (at rest,
// scroll 0). This is the bug class sticky-dock-covers-controls: a sticky bottom bet dock sits over the game's own controls (Bet,
// Deal, Spin, Roll, the mine-count buttons) on a short phone window, so they cannot be seen or tapped until the page is scrolled.
// The sibling check tools/ui/sticky-cover.cjs covers the game's picture; this one covers its controls.
//
// For each route and viewport: a dock is a sticky or fixed element, not a modal, that starts below the top edge of the viewport
// (so the top bar is not one) and is at most half the viewport high. A control is a visible button, [role=button], input, select,
// textarea or link inside .game that has no pinned ancestor of its own (it is in flow). The centre of its part inside the viewport is
// hit-tested with elementFromPoint; the control is covered when the element there is inside a dock that does not contain the control.
// A control with no part in the viewport at rest is not judged: it is reached by scrolling.
// KNOWN_COVERS lists the accepted instances, each with its reason, as overlap-check.cjs does; a new cover fails the run.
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
// accepted instances: route@WxH, then the control label prefixes and the reason
const KNOWN_COVERS = {
  // roulette's 0 cell sits under the sticky bet bar at 320 by 568 at rest and is reached by scrolling (overlap-check.cjs, set 1653)
  'roulette@320x568': ['Bet on 0'],
  'rouletteboost@320x568': ['Bet on 0'],
  // Pack Rip's set chips sit under the sticky action panel at 320 by 568 at rest; the All chip is the way to the sets that do not fit (packrip.cjs)
  'packrip@320x568': ['Cindervale', 'Gloomwood'],
};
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
        // docks: sticky or fixed elements below the top edge that are not a modal and are at most half the viewport high
        const docks = [...document.querySelectorAll('body *')].filter((e) => {
          if (!pinned(e) || e.closest('.modal-backdrop, .modal, [role=dialog], dialog')) return false;
          const r = e.getBoundingClientRect();
          return getComputedStyle(e).display !== 'none' && r.height > 0 && r.top > 2 && r.height <= H / 2;
        });
        const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.value || e.id || e.className || e.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 30) || e.tagName;
        const controls = [...document.querySelectorAll('.game button, .game [role=button], .game input, .game select, .game textarea, .game a[href]')].filter((e) => {
          const cs = getComputedStyle(e), r = e.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0 || r.height <= 0) return false;
          for (let p = e.parentElement; p; p = p.parentElement) if (pinned(p)) return false; // not in flow
          return r.right > 0 && r.bottom > 0 && r.left < W && r.top < H; // some part in the viewport at rest
        });
        const cls = (e) => (typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '').trim().slice(0, 30) || e.tagName;
        const out = [];
        for (const c of controls) {
          const r = c.getBoundingClientRect();
          const l = Math.max(r.left, 0), t = Math.max(r.top, 0), rr = Math.min(r.right, W), bb = Math.min(r.bottom, H);
          const hit = document.elementFromPoint((l + rr) / 2, (t + bb) / 2);
          if (!hit) continue;
          const dock = docks.find((d) => d.contains(hit) && !d.contains(c));
          if (dock) out.push({ control: label(c), dock: cls(dock) });
        }
        return { controls: controls.length, docks: docks.length, out };
      });
      screens++; judged += res.controls;
      const key = `${id || 'lobby'}@${vp.width}x${vp.height}`;
      for (const o of res.out) {
        if ((KNOWN_COVERS[key] || []).some((k) => o.control.startsWith(k))) continue;
        rows.push(`${key}  ${o.control} is covered by ${o.dock}`);
      }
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
