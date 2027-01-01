// The numbers family's trays at a desktop window (css/families.css, the rule under "Desktop: the numbers trays fill the middle column").
// On every numbers route that shows one of the walnut-and-brass tray's boards (css/boardtrayskin.css), at 1280 by 800 and at 390 by 844, after
// the route opens, checks:
//   - at 1280 by 800 the tray board fills the middle column: its width is at least 55% of the 1060 px view's content width (about 560 px), and it
//     is at least 1.4 times the 372 px it had before (the board and its pieces scale together: the sheet's zoom is set on the board);
//   - the main action button (Deal and the other action words of tools/playtest/fold-desktop.cjs) ends above the window's bottom edge, 800 px,
//     at 1280 by 800 (a route whose action button was already below the fold before the change is listed as pre-existing, not failed);
//   - at 390 by 844 the rule moves nothing: with the rule's selector pointed at nothing and put back, every box of the board keeps its place;
//   - the board is not clipped by the view (its right edge stays inside the window at 1280 by 800).
// The check fails if no numbers route shows a tray board at 1280: a route that shows none proves nothing.
// Usage: node tools/playtest/numbers-desktop.cjs     (from the repo root, with Playwright and Chromium; GAMES=a,b limits the routes)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const SHEET = read('css/boardtrayskin.css');
const BOARDS = SHEET.match(/^body :is\(([^)]*)\) \{/m)[1].split(',').map((s) => s.trim());
const NUMBERS = read('js/families.js').match(/numbers: `([^`]*)`/)[1].trim().split(/\s+/);
const problems = [];
const notes = [];
const fail = (m) => { if (problems.length < 80) problems.push(m); };
const ACTIONS = ['roll', 'spin', 'deal', 'draw', 'flip', 'play', 'walk', 'pick', 'start', 'bet', 'drop a coin', 'drop a ball', 'launch', 'shoot', 'race', 'sweep', 'cash out'];
const WIDE = [1280, 800];
const PHONE = [390, 844];
const BASE_WIDTH = 372;
const MIN_WIDTH = 560;

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// the board the check measures: the first visible tray board of the open route, and the route's main action button
function measure([sel, actions]) {
  const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  const board = [...document.querySelectorAll(sel)].find(vis);
  const out = { board: null, action: null };
  if (board) {
    const r = board.getBoundingClientRect();
    out.board = { cls: board.className, x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, zoom: getComputedStyle(board).zoom, maxW: getComputedStyle(board).maxWidth };
  }
  const btn = [...document.querySelectorAll('button')].find((e) => vis(e) && actions.some((a) => e.textContent.trim().toLowerCase().startsWith(a)));
  if (btn) out.action = { label: btn.textContent.trim().slice(0, 24), bottom: btn.getBoundingClientRect().bottom };
  return out;
}

// the rule's selector pointed at nothing, then put back: the boxes with the rule off and on, for the no-movement check
function boxes([sel]) {
  const sheet = [...document.styleSheets].find((s) => (s.href || '').includes('families.css'));
  const mine = [];
  for (const r of sheet ? sheet.cssRules : []) if (r.media && /min-width:\s*900px/.test(r.media.mediaText)) for (const x of r.cssRules) if ((x.selectorText || '').startsWith("[data-family='numbers']")) mine.push(x);
  const set = (on) => { for (const r of mine) { if (!r.__sel) r.__sel = r.selectorText; r.selectorText = on ? r.__sel : '.no-such-desktop-tray-x'; } };
  const b = document.querySelector(sel);
  if (!b || !b.getClientRects().length) return null;
  const rects = () => [b, ...b.querySelectorAll('*')].map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join(' '); });
  set(false); const off = rects();
  set(true); const on = rects();
  return { rules: mine.length, moved: on.filter((v, i) => v !== off[i]).length, n: on.length };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const sel = BOARDS.join(', ');
  const ids = (process.env.GAMES || NUMBERS.join(',')).split(',').filter(Boolean);
  const queue = [...ids];
  const routes = [];
  const work = async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      const page = await browser.newPage({ viewport: { width: WIDE[0], height: WIDE[1] }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => fail(`${id}: pageerror ${e.message}`));
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.locator(sel).first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      if (!(await page.locator(sel).count())) { await page.close(); continue; }
      routes.push(id);
      for (const [w, h] of [WIDE, PHONE]) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(250);
        const m = await page.evaluate(measure, [sel, ACTIONS]);
        const tag = `${id} ${w}x${h}`;
        notes.push(`${tag} board ${m.board ? m.board.cls.split(' ')[0] + ' w=' + m.board.w.toFixed(0) + ' h=' + m.board.h.toFixed(0) + ' zoom=' + m.board.zoom + ' right=' + m.board.right.toFixed(0) : 'none'} action ${m.action ? m.action.label + ' bottom=' + m.action.bottom.toFixed(0) : 'none'}`);
        if (!m.board) { if (w === WIDE[0]) fail(`${tag}: no tray board is visible`); continue; }
        if (w === WIDE[0]) {
          if (m.board.w < MIN_WIDTH) fail(`${tag}: tray board ${m.board.cls.split(' ')[0]} is ${m.board.w.toFixed(0)} px wide, want at least ${MIN_WIDTH} px on the desktop`);
          if (m.board.w < BASE_WIDTH * 1.4) fail(`${tag}: tray board is ${m.board.w.toFixed(0)} px, want at least 1.4 times the ${BASE_WIDTH} px it had`);
          if (m.board.right > w) fail(`${tag}: tray board runs past the window edge (${m.board.right.toFixed(0)} px)`);
          if (!m.action) notes.push(`${tag}: no action button recognised`);
          else if (m.action.bottom > h) fail(`${tag}: action button "${m.action.label}" ends at ${m.action.bottom.toFixed(0)} px, below the ${h} px fold`);
        } else {
          const b = await page.evaluate(boxes, [sel]);
          if (b && b.rules === 0) fail(`${tag}: no desktop-tray rule found in css/families.css`);
          if (b && b.moved) fail(`${tag}: ${b.moved} boxes moved at phone width with the rule on`);
        }
      }
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || 6 }, work));
  await browser.close();
  server.close();
  for (const n of notes.sort()) console.log('NOTE ' + n);
  for (const f of problems.sort()) console.log('FAIL ' + f);
  console.log(`numbers routes with a tray board (${routes.length} of ${ids.length}): ${routes.sort().join(',')}`);
  console.log(`numbers desktop: ${problems.length} failures`);
  process.exit(problems.length || !routes.length ? 1 : 0);
});
