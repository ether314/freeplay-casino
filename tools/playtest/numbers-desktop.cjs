// The numbers family's trays at a desktop window (css/families.css, the last rule: "Desktop: the numbers trays and their pieces grow").
// On every numbers route that shows one of the walnut-and-brass tray's boards (css/boardtrayskin.css: the tray list plus Domino Chain's row and
// Gap Fill's line), after the route opens, with the rule on and with its selector pointed at nothing (then put back), checks:
//   - at 1280 by 800 the rule makes the tray board at least 1.15 times as wide as it was (the shared zoom is 1.2: pieces, text and frame grow with it);
//   - at 1280 by 800 the main action button (Deal and the other action words of tools/playtest/fold-desktop.cjs) ends above the 800 px fold,
//     with the rule on, and it did not end lower than that with the rule off (so the rule never pushes a button below the fold);
//   - at 390 by 844 the rule moves nothing: every box of the board keeps its place with the rule on and off;
//   - the grown board still fits the window: its right edge stays inside 1280 px.
// The check fails if no numbers route shows a tray board at 1280: a route that shows none proves nothing.
// Usage: node tools/playtest/numbers-desktop.cjs     (from the repo root, with Playwright and Chromium; GAMES=a,b limits the routes, JOBS=6 sets how many run at once)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const SHEET = read('css/boardtrayskin.css');
const BOARDS = SHEET.match(/^body :is\(([^)]*)\) \{/m)[1].split(',').map((s) => s.trim());
const FLAT = [...SHEET.matchAll(/^html body :is\(([^)]*)\) \{ border-image: url\('\.\.\/assets\/pieces\/board-tray\.webp'\) 40 \/ 20px \/ 4px round; \}/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
const TRAY = [...BOARDS, ...FLAT];
const NUMBERS = read('js/families.js').match(/numbers: `([^`]*)`/)[1].trim().split(/\s+/);
const problems = [];
const notes = [];
const fail = (m) => { if (problems.length < 80) problems.push(m); };
const ACTIONS = ['roll', 'spin', 'deal', 'draw', 'flip', 'play', 'walk', 'pick', 'start', 'bet', 'drop a coin', 'drop a ball', 'launch', 'shoot', 'race', 'sweep', 'cash out'];
const WIDE = [1280, 800];
const PHONE = [390, 844];
const MIN_GROWTH = 1.15;

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// the first visible tray board of the open route, and the route's main action button (bottom edge), in one synchronous pass
function measure([sel, actions]) {
  const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  const board = [...document.querySelectorAll(sel)].find(vis);
  const out = { board: null, action: null };
  if (board) {
    const r = board.getBoundingClientRect();
    out.board = { cls: board.className, w: r.width, h: r.height, right: r.right, zoom: getComputedStyle(board).zoom, style: (board.getAttribute('style') || '').slice(0, 80) + ' tr=' + getComputedStyle(board).transition.slice(0, 60) };
  }
  const btn = [...document.querySelectorAll('button')].find((e) => vis(e) && actions.some((a) => e.textContent.trim().toLowerCase().startsWith(a)));
  if (btn) out.action = { label: btn.textContent.trim().slice(0, 24), bottom: btn.getBoundingClientRect().bottom };
  return out;
}

// every box of the first visible board and its descendants, with the rule off and on (its selector pointed at nothing, then put back)
function boxes([sel]) {
  const mine = [];
  for (const sheet of [...document.styleSheets].filter((s) => (s.href || '').includes('families.css'))) for (const r of sheet.cssRules) if (r.media && /min-width:\s*900px/.test(r.media.mediaText)) for (const x of r.cssRules) if (/data-family.*numbers/.test(x.selectorText || '')) mine.push(x);
  const set = (on) => { for (const r of mine) { if (!r.__sel) r.__sel = r.selectorText; r.selectorText = on ? r.__sel : '.no-such-desktop-tray-x'; } };
  const b = [...document.querySelectorAll(sel)].find((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0);
  if (!b) return null;
  const rects = () => [b, ...b.querySelectorAll('*')].map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join(' '); });
  set(false); const off = rects();
  set(true); const on = rects();
  return { rules: mine.length, moved: on.filter((v, i) => v !== off[i]).length };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const sel = TRAY.join(', ');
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
      const rulesOnOff = async (w, h) => {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(250);
        const tag = `${id} ${w}x${h}`;
        const b = await page.evaluate(boxes, [sel]);
        if (!b) { if (w === WIDE[0]) fail(`${tag}: no tray board is visible`); return; }
        if (!b.rules) fail(`${tag}: no desktop rule found in css/families.css`);
        return { tag, moved: b.moved };
      };
      // 1280 by 800: rule on (the page's own state) and off (the same sheet with the rule pointed at nothing)
      await page.setViewportSize({ width: WIDE[0], height: WIDE[1] });
      await page.waitForTimeout(250);
      const on = await page.evaluate(measure, [sel, ACTIONS]);
      if (!on.board) { fail(`${id} ${WIDE[0]}x${WIDE[1]}: no tray board is visible`); await page.close(); continue; }
      const toggled = await page.evaluate(() => { let n = 0; for (const sh of [...document.styleSheets].filter((s) => (s.href || '').includes('families.css'))) for (const r of sh.cssRules) if (r.media && /min-width:\s*900px/.test(r.media.mediaText)) for (const x of r.cssRules) if (/data-family.*numbers/.test(x.selectorText || '')) { if (!x.__sel) x.__sel = x.selectorText; x.selectorText = '.no-such-desktop-tray-x'; n++; } return n; });
      await page.waitForTimeout(400);
      const off = await page.evaluate(measure, [sel, ACTIONS]);
      await page.evaluate(() => { for (const sh of [...document.styleSheets].filter((s) => (s.href || '').includes('families.css'))) for (const r of sh.cssRules) if (r.media && /min-width:\s*900px/.test(r.media.mediaText)) for (const x of r.cssRules) if (x.__sel) x.selectorText = x.__sel; });
      const tag = `${id} ${WIDE[0]}x${WIDE[1]}`;
      const grow = off.board ? on.board.w / off.board.w : 0;
      notes.push(`${tag} ${on.board.cls.split(' ')[0]} w ${off.board.w.toFixed(0)} -> ${on.board.w.toFixed(0)} (x${grow.toFixed(2)}) h ${off.board.h.toFixed(0)} -> ${on.board.h.toFixed(0)} action ${on.action ? on.action.label + ' ' + (off.action ? off.action.bottom.toFixed(0) : '-') + ' -> ' + on.action.bottom.toFixed(0) : 'none'} toggled ${toggled} zoomOn ${on.board.zoom} zoomOff ${off.board.zoom} inline ${on.board.style}`);
      if (grow < MIN_GROWTH) fail(`${tag}: tray board ${on.board.cls.split(' ')[0]} grew by x${grow.toFixed(2)}, want at least x${MIN_GROWTH}`);
      if (on.board.right > WIDE[0]) fail(`${tag}: tray board runs past the window edge (${on.board.right.toFixed(0)} px)`);
      if (on.action && on.action.bottom > WIDE[1]) fail(`${tag}: action button "${on.action.label}" ends at ${on.action.bottom.toFixed(0)} px, below the ${WIDE[1]} px fold`);
      if (on.action && off.action && on.action.bottom > WIDE[1] && off.action.bottom <= WIDE[1]) fail(`${tag}: the rule pushes "${on.action.label}" below the fold`);
      const phone = await rulesOnOff(PHONE[0], PHONE[1]);
      if (phone && phone.moved) fail(`${id} ${PHONE[0]}x${PHONE[1]}: ${phone.moved} boxes moved at phone width with the rule on`);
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
