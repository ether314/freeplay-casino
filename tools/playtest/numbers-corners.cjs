// The numbers family's board corners (css/families.css, --fam-corner: assets/family/corner-numbers.webp on each corner of the walnut-and-brass
// tray). On every numbers route that shows one of the tray's boards, at phone widths (320 and 390 px) and a desktop width, after one dealt round, checks:
//   - every such board has the rosette on all four corners (its ::after paints the picture four times), the ::after is absolute and
//     pointer-events none, and the board is position: relative to hold it;
//   - the rosette lies under everything in the board (z-index -1 inside an isolated board), so it covers no piece or label;
//   - the rosette is not a click target: a point on each corner reaches the board's own element or a piece of it, never the ::after
//     (elementFromPoint is taken with the ::after hidden and shown, and the hit must not change);
//   - the lilac frame (--fam-frame: assets/family/frame-numbers.webp, drawn as the ::after's border image, 18 px wide, inside the walnut-and-brass
//     tray; its band's placement is arithmetic from the picture, not measured here) is on every such board, and its corners stay the rosettes' (background-origin border-box);
//   - the lilac frame sits on the box edge of the three numbers rim boards with the slim tray (balancebeam, weighingscale, zigzag: their ::after
//     is set 8 px out, inset -8px, so the line meets the slim tray, and the board's overflow is visible, so the frame outside the box is not cut
//     off); the other tray boards keep it at inset 0;
//   - nothing moves: the board and everything in it keep their boxes with css/families.css off and on (the sheet also carries the tokens and
//     backdrops, which change no box);
//   - with the family taken off the screen (main.view[data-family] removed), no board shows the rosette.
// The rosette rules' board list must be the tray's board list (css/boardtrayskin.css), the slim-tray rim boards included; the outset rule
// (third numbers rule in css/families.css) lists exactly the three numbers rim boards, none of which may clip its box.
// The check fails if no numbers route shows a board: a route that shows none proves nothing.
// Usage: node tools/playtest/numbers-corners.cjs     (needs Playwright with Chromium; GAMES=a,b limits the routes, JOBS=6 sets how many run at once)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const SHEET = read('css/boardtrayskin.css');
const BOARDS = SHEET.match(/^body :is\(([^)]*)\) \{/m)[1].split(',').map((s) => s.trim());
// a board the sheet leaves without a tray (a `border-image: none` list) wears no rosette either; the sheet may have no such list
const BARE = [...SHEET.matchAll(/^html body :is\(([^)]*)\) \{ border-image: none; \}/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
// Domino Chain's row and Gap Fill's line wear the same standard tray by their own rule in css/boardtrayskin.css (not a `body :is` board list)
const FLAT = [...SHEET.matchAll(/^html body :is\(([^)]*)\) \{ border-image: url\('\.\.\/assets\/pieces\/board-tray\.webp'\) 40 \/ 20px \/ 4px round; \}/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
const TRAY = [...BOARDS.filter((b) => !BARE.includes(b)), ...FLAT];
const NUMBERS = read('js/families.js').match(/numbers: `([^`]*)`/)[1].trim().split(/\s+/);
const SIZES = [[320, 640], [390, 844], [1280, 900]];
const PIC = 'corner-numbers.webp';
const FRAME = 'frame-numbers.webp';
const problems = [];
const fail = (m) => { if (problems.length < 80) problems.push(m); };

const picPath = path.join(ROOT, 'assets', 'family', PIC);
if (!fs.existsSync(picPath)) fail(`assets/family/${PIC} is missing`);
else if (fs.statSync(picPath).size >= 2048) fail(`assets/family/${PIC} is ${fs.statSync(picPath).size} bytes, the corner is meant to stay under 2 KB`);
const framePath = path.join(ROOT, 'assets', 'family', FRAME);
if (!fs.existsSync(framePath)) fail(`assets/family/${FRAME} is missing`);
else if (fs.statSync(framePath).size >= 2048) fail(`assets/family/${FRAME} is ${fs.statSync(framePath).size} bytes, the frame is meant to stay under 2 KB`);
if (!/--fam-frame: url\('\.\.\/assets\/family\/frame-numbers\.webp'\)/.test(read('css/families.css'))) fail('css/families.css: --fam-frame does not point at assets/family/frame-numbers.webp');

const LISTS = [...read('css/families.css').matchAll(/^\[data-family='numbers'\] :is\(([^)]*)\)/gm)].map((m) => m[1].split(',').map((s) => s.trim()).sort().join(' '));
// the three numbers rim boards with the slim tray, and the frame's outset (inset -8px) that puts their line on the box edge (css/families.css)
const OUTSET = ['bb-board', 'wsc-board', 'zz-board'];
const OUTSET_INSET = '-8px -8px -8px -8px';
const TRAY_LIST = [...TRAY].sort().join(' ');
if (LISTS.length !== 3 || LISTS[0] !== TRAY_LIST || LISTS[1] !== TRAY_LIST || LISTS[2] !== OUTSET.map((c) => '.' + c).sort().join(' ')) fail(`css/families.css: the numbers rules (${LISTS.length}, want 3: two rosette rules on the tray's boards, one outset rule on ${OUTSET.join(' ')}) do not match css/boardtrayskin.css`);

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// one synchronous pass, so no animation moves between the measurements. Only the two rosette rules are switched off (their selector is
// pointed at nothing and put back), so the boxes compared are the ones this change could move, not the family's fonts and tokens
function measure([sel]) {
  const sheet = [...document.styleSheets].find((s) => (s.href || '').includes('families.css'));
  const mine = sheet ? [...sheet.cssRules].filter((r) => /^\[data-family=.?numbers.?\] :is\(/.test(r.selectorText || '')) : [];
  const set = (on) => { for (const r of mine) { if (!r.__sel) r.__sel = r.selectorText; r.selectorText = on ? r.__sel : '.no-such-rosette-x'; } };
  const out = [];
  if (mine.length < 2) return [{ name: 'rules', pic: 0, problems: [`found ${mine.length} numbers rules in families.css, want at least 2`], moved: 0, hitsSame: true }];
  for (const el of document.querySelectorAll(sel)) {
    if (!el.getClientRects().length) continue;
    const rects = () => [el, ...el.querySelectorAll('*')].map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join(' '); });
    set(true);
    const after = getComputedStyle(el, '::after');
    const pic = (after.backgroundImage.match(/corner-numbers/g) || []).length;
    const own = getComputedStyle(el);
    const rec = { zoom: parseFloat(getComputedStyle(el).zoom) || 1, name: el.classList[0], pic, position: after.position, pointer: after.pointerEvents, layer: after.zIndex, boardPosition: own.position, isolation: own.isolation, frame: after.borderImageSource.includes('frame-numbers'), frameWidth: after.borderTopWidth, origin: after.backgroundOrigin, problems: [], cls: [...el.classList].join(' '), overflow: own.overflowX + ' ' + own.overflowY, inset: [after.top, after.right, after.bottom, after.left].join(' ') };
    // the four corners: a point just inside each corner must reach the same element with the rosette on or off
    const r = el.getBoundingClientRect();
    const corners = [[r.left + 9, r.top + 9], [r.right - 9, r.top + 9], [r.left + 9, r.bottom - 9], [r.right - 9, r.bottom - 9]];
    const hitsOn = corners.map(([x, y]) => { const h = document.elementFromPoint(x, y); return h ? h.className + '|' + h.tagName : 'none'; });
    const on = rects();
    set(false);
    const hitsOff = corners.map(([x, y]) => { const h = document.elementFromPoint(x, y); return h ? h.className + '|' + h.tagName : 'none'; });
    const off = rects();
    set(true);
    rec.hitsSame = hitsOn.join() === hitsOff.join();
    rec.moved = on.filter((v, i) => v !== off[i]).length;
    out.push(rec);
  }
  set(true);
  return out;
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const sel = TRAY.join(', ');
  const ids = (process.env.GAMES || NUMBERS.join(',')).split(',').filter(Boolean);
  const queue = [...ids];
  const routes = [];
  let measured = 0;
  let browser = null;
  try {
    browser = await chromium.launch();
    // the pictures must decode to their drawn sizes, not just exist: a truncated or unsupported WebP would leave the rosette and the frame
    // invisible while every computed-style check stays green
    const pics = await browser.newPage();
    try {
      await pics.goto(base, { waitUntil: 'load' });
      for (const [file, w, h] of [[PIC, 36, 36], [FRAME, 40, 40]]) {
        const got = await pics.evaluate(async (src) => {
          const im = new Image();
          im.src = src;
          try { await im.decode(); } catch (e) { return { err: String(e) }; }
          return { w: im.naturalWidth, h: im.naturalHeight };
        }, base + 'assets/family/' + file);
        if (got.err || got.w !== w || got.h !== h) fail(`assets/family/${file} does not decode to ${w} x ${h} (${got.err || got.w + ' x ' + got.h})`);
      }
    } finally {
      await pics.close().catch(() => {});
    }
    const work = async () => {
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
        try {
          page.on('pageerror', (e) => fail(`${id}: pageerror ${e.message}`));
          await page.goto(base + '#/' + id, { waitUntil: 'load' });
          await page.locator(sel).first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
          await page.waitForTimeout(300);
          if (!(await page.locator(sel).count())) continue;
          routes.push(id);
          await page.locator('.game .chips button').nth(1).click({ timeout: 500 }).catch(() => {});
          await page.locator('.game button.btn-primary, .mg button.btn-primary').first().click({ timeout: 500 }).catch(() => {});
          await page.waitForTimeout(1500);
          await page.waitForFunction(() => [...document.styleSheets].some((s) => (s.href || '').includes('families.css')), null, { timeout: 5000 })
            .catch(() => fail(`${id}: css/families.css is not loaded`));
          for (const [width, height] of SIZES) {
            await page.setViewportSize({ width, height });
            // wait until the window really is this size, so a read never lands on the previous window's state
            const applied = await page.waitForFunction(([w, h]) => window.innerWidth === w && window.innerHeight === h, [width, height], { timeout: 5000 }).then(() => true, () => false);
            if (!applied) fail(`${id}: the window did not reach ${width}x${height}`);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
            // the zoom can lag the window by a frame (reduced motion shortens transitions, it does not skip them): wait until the first visible board shows
            // the zoom this window must give, and fail loudly if it never does, so a read never takes the previous window's state
            // the zoom the desktop rule must give this window (css/families.css: 1.2 at 900 px wide and 800 px tall and up, else 1)
            const wantZoom = width >= 900 && height >= 800 ? 1.2 : 1;
            const wantFrame = Math.floor(18 * wantZoom) / wantZoom;
            // every visible board shows the zoom and, where it has the lilac frame, the frame width this window must give (a border width can lag a frame too)
            const settled = await page.waitForFunction(([q, want, frame]) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length).every((e) => {
              if (Math.abs(parseFloat(getComputedStyle(e).zoom) - want) > 0.001) return false;
              const after = getComputedStyle(e, '::after');
              return !after.borderImageSource.includes('frame-numbers') || Math.abs(parseFloat(after.borderTopWidth) - frame) < 0.05;
            }), [sel, wantZoom, wantFrame], { timeout: 5000 }).then(() => true, () => false);
            if (!settled) fail(`${id} ${width}x${height}: the boards' zoom or frame did not settle at ${wantZoom} and ${wantFrame}px`);
            const family = await page.evaluate(() => document.querySelector('main.view, .view')?.dataset.family || '');
            if (family !== 'numbers') fail(`${id}: the screen is marked "${family}", not numbers`);
            const got = await page.evaluate(measure, [sel]);
            for (const b of got) {
              measured++;
              if (b.pic !== 4) b.problems.push(`${b.pic} corner pictures, want 4`);
              if (b.position !== 'absolute') b.problems.push(`ornament position ${b.position}`);
              if (b.pointer !== 'none') b.problems.push(`ornament pointer-events ${b.pointer}`);
              if (b.boardPosition !== 'relative') b.problems.push(`board position ${b.boardPosition}`);
              if (!b.frame) b.problems.push('no lilac frame: the ornament has no frame-numbers border image');
              // a board on the desktop zoom draws its frame at 18 times the zoom, and a border width is rounded down to whole device pixels
              // (CSS), so the zoomed 21.6 px reads as 21, and 21 / 1.2 = 17.5 px is what Chrome reports
              if (Math.abs(b.zoom - wantZoom) > 0.001) b.problems.push(`zoom ${b.zoom}, want ${wantZoom} at ${width}x${height}`);
                if (b.frame && Math.abs(parseFloat(b.frameWidth) - wantFrame) > 0.05) b.problems.push(`frame border ${b.frameWidth}, want ${wantFrame}px at zoom ${wantZoom}`);
              if (b.frame && !b.origin.split(',').every((v) => v.trim() === 'border-box')) b.problems.push(`ornament background origin ${b.origin}, want border-box (the rosettes would move in by the frame's border)`);
              if (b.layer !== '-1' || b.isolation !== 'isolate') b.problems.push(`ornament can cover pieces: z-index ${b.layer}, board isolation ${b.isolation}`);
              if (!b.hitsSame) b.problems.push('a corner point hits another element with the sheet on than off');
              if (b.moved) b.problems.push(`${b.moved} boxes moved with the sheet on`);
              const outset = OUTSET.some((c) => b.cls.split(' ').includes(c));
              const wantInset = outset ? OUTSET_INSET : '0px 0px 0px 0px';
              if (b.inset !== wantInset) b.problems.push(`lilac frame inset ${b.inset}, want ${wantInset} (${outset ? 'rim board: the line meets the slim tray' : 'the line on the box edge'})`);
              if (outset && b.overflow !== 'visible visible') b.problems.push(`board overflow ${b.overflow}: it cuts off the lilac frame that stands outside the box`);
              for (const p of b.problems) fail(`${id} ${width}x${height} .${b.name}: ${p}`);
            }
            if (width === SIZES[0][0] && got.length) {
              // the control: the same board with the family taken off the screen shows no rosette
              const saved = await page.evaluate(() => { const v = document.querySelector('main.view, .view'); const f = v ? v.dataset.family : undefined; if (v) delete v.dataset.family; return f; });
              await page.waitForTimeout(100);
              const off = await page.evaluate(measure, [sel]);
              for (const b of off) if (b.pic) fail(`${id}: .${b.name} shows the rosette with the family off the screen`);
              await page.evaluate((f) => { const v = document.querySelector('main.view, .view'); if (v && f) v.dataset.family = f; }, saved);
            }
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
  for (const f of problems) console.log('FAIL ' + f);
  console.log(`numbers routes with a tray board (${routes.length} of ${ids.length}): ${routes.sort().join(',')}`);
  console.log(`numbers corners: ${measured} measurements, ${problems.length} failures`);
  process.exit(problems.length || !measured ? 1 : 0);
});
