// The numbers family's trays at a desktop window (css/families.css, the last rule: "Desktop: the numbers trays and their pieces grow").
// On every numbers route that shows one of the walnut-and-brass tray's boards (css/boardtrayskin.css: the tray list plus Domino Chain's row and
// Gap Fill's line), at each desktop window in DESKTOP (1280, 1024 and 900 px wide, all 800 px tall: the rule's lower bound), after the route opens,
// with the rule on and with its selector pointed at nothing (then put back), checks:
//   - every visible tray board at that window grows at least 1.15 times as wide with the rule on (the shared zoom is 1.2: pieces, text and frame grow with it);
//   - the main action button (Deal and the other action words of tools/playtest/fold-desktop.cjs) ends above the 800 px fold, with the rule on,
//     and it did not end lower than that with the rule off (so the rule never pushes a button below the fold);
//   - every grown board still fits the window: its right edge stays inside the window's width.
// Where the rule's media query does not apply (390 by 844 a phone; 932 by 430 and 1280 by 799, short windows under 800 px tall), every visible
// tray board keeps computed zoom 1, read directly, so a zoom added anywhere outside the rule fails too.
// The rule's selector list (the one `.view[data-family='numbers']` rule in css/families.css) must equal the tray list of css/boardtrayskin.css.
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
// the desktop windows the rule covers (its media query: at least 900 px wide and 800 px tall); the first one must show a tray board
const DESKTOP = [[1280, 800], [1024, 800], [900, 800]];
const QUIET = [[390, 844], [932, 430], [1280, 799]]; // windows the desktop rule must leave alone: a phone, or a window under 800 px tall
const MIN_GROWTH = 1.15;

// the one desktop rule of css/families.css must name exactly the tray boards of css/boardtrayskin.css
const ZOOM_LIST = (read('css/families.css').match(/@media \(min-width: 900px\) and \(min-height: 800px\) \{\s*\.view\[data-family='numbers'\] :is\(([\s\S]*?)\) \{ zoom: 1\.2; \}/) || [])[1];
if (!ZOOM_LIST) fail('css/families.css: no desktop zoom rule (min-width 900px, min-height 800px) for the numbers family');
else if (ZOOM_LIST.split(',').map((s) => s.trim()).sort().join(' ') !== [...TRAY].sort().join(' ')) fail('css/families.css: the desktop zoom rule does not name the tray boards of css/boardtrayskin.css');

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// every visible tray board of the open route, and the route's main action button (bottom edge), in one synchronous pass
function measure([sel, actions]) {
  const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  const boards = [...document.querySelectorAll(sel)].filter(vis).map((board) => {
    const r = board.getBoundingClientRect();
    return { cls: board.className, w: r.width, h: r.height, right: r.right, zoom: getComputedStyle(board).zoom, style: (board.getAttribute('style') || '').slice(0, 80) + ' tr=' + getComputedStyle(board).transition.slice(0, 60) };
  });
  let action = null;
  const btn = [...document.querySelectorAll('button')].find((e) => vis(e) && actions.some((a) => e.textContent.trim().toLowerCase().startsWith(a)));
  if (btn) action = { label: btn.textContent.trim().slice(0, 24), bottom: btn.getBoundingClientRect().bottom };
  return { boards, action };
}

// switches the desktop rules of css/families.css off (selector pointed at nothing) or back on; returns how many rules it found
function setDesktopRules(on) {
  let n = 0;
  for (const sh of [...document.styleSheets].filter((s) => (s.href || '').includes('families.css'))) for (const r of sh.cssRules) if (r.media && /min-width:\s*900px/.test(r.media.mediaText)) for (const x of r.cssRules) { if (!x.__sel && /data-family.*numbers/.test(x.selectorText || '')) x.__sel = x.selectorText; if (!x.__sel) continue; x.selectorText = on ? x.__sel : '.no-such-desktop-tray-x'; n++; }
  return n;
}

// the computed zoom of every visible tray board
function boardZooms([sel]) {
  const vis = (e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  return [...document.querySelectorAll(sel)].filter(vis).map((b) => ({ cls: b.className.split(' ')[0], zoom: parseFloat(getComputedStyle(b).zoom) }));
}

// one desktop window: the rule on (the page's own state) against off
async function checkDesktop(page, id, [w, h], sel) {
  const tag = `${id} ${w}x${h}`;
  await page.setViewportSize({ width: w, height: h });
  // wait until the first visible board shows the zoom this window gives (1.2 at 900 by 800 and up), so a read never lands a frame late
  const settled = await page.waitForFunction(([q, want]) => { const b = [...document.querySelectorAll(q)].find((e) => e.getClientRects().length); return !!b && Math.abs(parseFloat(getComputedStyle(b).zoom) - want) < 0.001; }, [sel, w >= 900 && h >= 800 ? 1.2 : 1], { timeout: 5000 }).then(() => true, () => false);
  if (!settled) fail(`${tag}: the board's zoom did not settle`);
  await page.waitForTimeout(100);
  const on = await page.evaluate(measure, [sel, ACTIONS]);
  if (!on.boards.length) { fail(`${tag}: no tray board is visible`); return; }
  const toggled = await page.evaluate(setDesktopRules, false);
  if (!toggled) fail(`${tag}: no desktop rule found in css/families.css`);
  await page.waitForTimeout(400);
  const off = await page.evaluate(measure, [sel, ACTIONS]);
  await page.evaluate(setDesktopRules, true);
  if (off.boards.length !== on.boards.length) fail(`${tag}: ${on.boards.length} tray boards with the rule, ${off.boards.length} without`);
  on.boards.forEach((b, i) => {
    const o = off.boards[i];
    if (!o) return;
    const grow = b.w / o.w;
    const bt = `${tag} ${b.cls.split(' ')[0]}`;
    notes.push(`${bt} w ${o.w.toFixed(0)} -> ${b.w.toFixed(0)} (x${grow.toFixed(2)}) h ${o.h.toFixed(0)} -> ${b.h.toFixed(0)} zoomOn ${b.zoom} zoomOff ${o.zoom} inline ${b.style}`);
    if (grow < MIN_GROWTH) fail(`${bt}: tray board grew by x${grow.toFixed(2)}, want at least x${MIN_GROWTH}`);
    if (b.right > w) fail(`${bt}: tray board runs past the window edge (${b.right.toFixed(0)} px)`);
  });
  if (!on.action) fail(`${tag}: no action button found with the rule on (the action words of ACTIONS)`);
  if (!off.action) fail(`${tag}: no action button found with the rule off (the action words of ACTIONS)`);
  if (on.action) notes.push(`${tag} action ${on.action.label} ${off.action ? off.action.bottom.toFixed(0) : '-'} -> ${on.action.bottom.toFixed(0)}`);
  if (on.action && on.action.bottom > h) fail(`${tag}: action button "${on.action.label}" ends at ${on.action.bottom.toFixed(0)} px, below the ${h} px fold`);
  if (on.action && off.action && on.action.bottom > h && off.action.bottom <= h) fail(`${tag}: the rule pushes "${on.action.label}" below the fold`);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const sel = TRAY.join(', ');
  const ids = (process.env.GAMES || NUMBERS.join(',')).split(',').filter(Boolean);
  const queue = [...ids];
  const routes = [];
  let browser = null;
  try {
    browser = await chromium.launch();
    const work = async () => {
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        const page = await browser.newPage({ viewport: { width: DESKTOP[0][0], height: DESKTOP[0][1] }, reducedMotion: 'reduce' });
        try {
          page.on('pageerror', (e) => fail(`${id}: pageerror ${e.message}`));
          await page.goto(base + '#/' + id, { waitUntil: 'load' });
          await page.locator(sel).first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
          await page.waitForTimeout(300);
          if (!(await page.locator(sel).count())) continue;
          routes.push(id);
          for (const size of DESKTOP) await checkDesktop(page, id, size, sel);
          // the windows the rule must leave alone: every visible tray board keeps zoom 1
          for (const [qw, qh] of QUIET) {
            const quietTag = `${id} ${qw}x${qh}`;
            await page.setViewportSize({ width: qw, height: qh });
            await page.waitForTimeout(400);
            const zooms = await page.evaluate(boardZooms, [sel]);
            if (!zooms.length) fail(`${quietTag}: no tray board is visible`);
            for (const z of zooms) if (Math.abs(z.zoom - 1) > 0.001) fail(`${quietTag} ${z.cls}: tray board zoom ${z.zoom}, want 1 where the desktop rule does not apply`);
          }
        } catch (e) {
          fail(`${id}: check stopped: ${String(e && e.message || e).split('\n')[0]}`);
        } finally {
          await page.close().catch(() => {});
        }
      }
    };
    await Promise.all(Array.from({ length: Number(process.env.JOBS) || 6 }, work));
  } catch (e) {
    fail(`check stopped: ${String(e && e.message || e).split('\n')[0]}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.close();
  }
  for (const n of notes.sort()) console.log('NOTE ' + n);
  for (const f of problems.sort()) console.log('FAIL ' + f);
  console.log(`numbers routes with a tray board (${routes.length} of ${ids.length}): ${routes.sort().join(',')}`);
  console.log(`numbers desktop: ${problems.length} failures`);
  process.exit(problems.length || !routes.length ? 1 : 0);
});
