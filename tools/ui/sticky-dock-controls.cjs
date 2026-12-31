// Checks that no in-flow control of a game is hidden under a bottom-pinned sticky or fixed dock when the screen loads (at rest,
// scroll 0). This is the bug class sticky-dock-covers-controls: a sticky bottom bet dock sits over the game's own controls (Bet,
// Deal, Spin, Roll, the mine-count buttons) on a short phone window, so they cannot be seen or tapped until the page is scrolled.
// The sibling check tools/ui/sticky-cover.cjs covers the game's picture; this one covers its controls.
//
// For each route and viewport: a dock is a sticky or fixed element, not a modal, that starts below the top edge of the viewport or
// reaches its bottom edge (so the top bar is not one), however tall it is. A control is a visible button, [role=button], input,
// select, textarea or link inside .game that has no pinned ancestor of its own (it is in flow). Its part inside the viewport is
// hit-tested with elementFromPoint at the centre, the middle of the top and bottom edges and the four corners, each up to 4 px in from
// the edge (so a thinner sliver is not reported); the control is covered when any of those points is inside a dock that does not
// contain the control. A control with no part in the viewport at rest is not judged: it is reached by scrolling.
// KNOWN_COVERS lists the accepted instances, each with its reason, as overlap-check.cjs does; a new cover fails the run.
//
// Usage: node tools/ui/sticky-dock-controls.cjs [--viewports 320x568] [--ids a,b] [--report FILE] [--css CSS]
//   --viewports  comma list of WxH, default 320x568 (the short phone where the class was seen)
//   --ids        limits the run to those routes ('lobby' is the empty route); without it, every route from audit.cjs list
//   --css        adds a stylesheet to every page: a rule that pins a dock, to prove the check fires
// Prints one row per covered control and a summary line. Exits 1 when any row is printed, 2 on a crash, 0 otherwise.
// The file server and the in-page verdict have their own test: node tools/ui/sticky-dock-controls-test.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
// accepted instances: route@WxH, then the control label prefixes and the reason. The positions were measured by this check at
// 320 by 568 (vertical extent in px); each control is reached by scrolling.
const KNOWN_COVERS = {
  // roulette's 0 cell (556 to 604) has its whole on-screen part under the sticky bet bar (344 to 568); overlap-check.cjs set 1653
  // records the same family at 320 by 640
  'roulette@320x568': ['Bet on 0'],
  'rouletteboost@320x568': ['Bet on 0'],
  // Pack Rip's sticky action panel starts at 428: the Cindervale and Gloomwood set chips (446 to 490) are wholly under it (the All
  // chip is the way to the sets that do not fit, packrip.cjs); the Tidepool and Sandmere chips (400 to 444) have their bottom 16 px
  // under it and the pack button (259 to 494) its bottom 66 px, so both stay tappable above the panel
  'packrip@320x568': ['Cindervale', 'Gloomwood', 'Tidepool', 'Sandmere', 'Rip open the Sprout Pack'],
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
// Serves the repo's files and nothing else: the decoded path must stay under ROOT ('..%2F' survives URL parsing, so the check
// comes after decoding).
const srv = http.createServer((q, r) => {
  const end = (status) => { r.writeHead(status); r.end(); };
  let name;
  try { name = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return end(400); }
  if (name.includes('\0')) return end(400);
  if (name.endsWith('/')) name += 'index.html';
  const p = path.resolve(ROOT, '.' + name);
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) return end(403);
  fs.readFile(p, (e, d) => {
    if (e) return end(404);
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
// Loopback only: the server is for this run's own browser.
const listen = () => new Promise((ok) => srv.listen(0, '127.0.0.1', ok));

// Runs in the page: the judged controls, and each one a dock covers.
function measure() {
  const H = innerHeight, W = innerWidth;
  const pinned = (e) => { const p = getComputedStyle(e).position; return p === 'sticky' || p === 'fixed'; };
  // docks: sticky or fixed elements, not a modal, that are not a top bar (below the top edge, or down to the bottom edge)
  const docks = [...document.querySelectorAll('body *')].filter((e) => {
    if (!pinned(e) || e.closest('.modal-backdrop, .modal, [role=dialog], dialog')) return false;
    const r = e.getBoundingClientRect();
    return getComputedStyle(e).display !== 'none' && r.height > 0 && (r.top > 2 || r.bottom >= H - 2);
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
    const x = (l + rr) / 2, y = (t + bb) / 2, dx = Math.min(4, (rr - l) / 4), dy = Math.min(4, (bb - t) / 4);
    const points = [[x, y], [x, t + dy], [x, bb - dy], [l + dx, t + dy], [rr - dx, t + dy], [l + dx, bb - dy], [rr - dx, bb - dy]];
    for (const [px, py] of points) {
      const hit = document.elementFromPoint(px, py);
      const dock = hit && docks.find((d) => d.contains(hit) && !d.contains(c));
      if (!dock) continue;
      const d = dock.getBoundingClientRect();
      out.push({ control: label(c), dock: cls(dock), at: `control ${Math.round(r.top)}-${Math.round(r.bottom)} px, dock ${Math.round(d.top)}-${Math.round(d.bottom)} px` });
      break;
    }
  }
  return { controls: controls.length, docks: docks.length, out };
}

async function main() {
  const { chromium } = require('playwright');
  const VIEWPORTS = (arg('--viewports') || '320x568').split(',').map((v) => { const [w, h] = v.split('x').map(Number); return { width: w, height: h }; });
  const REPORT = arg('--report');
  const EXTRA_CSS = arg('--css');
  const ids = arg('--ids')
    ? arg('--ids').split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim())).filter((s, i, a) => a.indexOf(s) === i)
    : execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
  await listen();
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let screens = 0, judged = 0;
  for (const vp of VIEWPORTS) {
    for (const id of ids) {
      // a fresh page per route, so one route's tall elements do not carry into the next
      const pg = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
      if (EXTRA_CSS) await pg.addInitScript((css) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }), EXTRA_CSS);
      await pg.goto(`http://127.0.0.1:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(1200);
      const res = await pg.evaluate(measure);
      screens++; judged += res.controls;
      const key = `${id || 'lobby'}@${vp.width}x${vp.height}`;
      for (const o of res.out) {
        if ((KNOWN_COVERS[key] || []).some((k) => o.control.startsWith(k))) continue;
        rows.push(`${key}  ${o.control} is covered by ${o.dock} (${o.at})`);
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
}

module.exports = { ROOT, srv, listen, measure, KNOWN_COVERS };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(2); });
