// The table games' felt and the slots' candy stage and win screen (js/card-skin.js, css/feltskin.css, css/slotskin.css, css/slotwin.css; art lane,
// 2026-12-14, the owner's goal "apply the visual improvements for blackjack to all table games and all card games, and for the slots apply the
// improvements from gumdrop candy slot to all the slot games").
//
//   node tools/playtest/stage-skin.cjs
//
// It proves, on the real pages:
//   - FELT: each table game (`.felt`) and each card game that draws a `.hl-row` loads css/feltskin.css, and its felt paints the fiber tile
//     (assets/felt-fibers.webp came back 200) under the gold piping; a `.hl-row` inside a `.felt` is left to the felt.
//   - SLOT STAGE: each of the nine small slots (and a Boost) loads css/slotskin.css, its reel box paints the Gumdrop backdrop (200) and has the
//     candy-cane trim (a `::after`), its cells have the plum lip, and nothing scrolls sideways at 320 px.
//   - WIN SCREEN: on every slot route but Gumdrop Falls the shared banner (`winBanner`) is a pink plaque with the three stars; on Dice, which is no
//     slot, the same banner is untouched.
//   - NEGATIVE: Dice does not load the slot sheets, Plinko loads none of the three, Gumdrop Falls does not load the win-screen sheet.
// Exit 1 on any failure. About a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});

const FELT_GAMES = ['baccarat', 'craps', 'dice', 'hilo', 'dragontiger', 'threecard', 'sicbo'];
const ROW_GAMES = ['twin', 'fivecard', 'aces5', 'reddog', 'suithunt'];
// route, the reel box and the cell of its stage
const SMALL = [
  ['triple', '.tr-reels', '.tr-reel'], ['nudge', '.tr-reels', '.tr-reel'], ['wildtriple', '.ww-reels', '.ww-reel'], ['bellbonus', '.bb-reels', '.bb-reel'],
  ['stardouble', '.sd-reels', '.sd-reel'], ['tworeel', '.tw-reels', '.tw-reel'], ['lucky5', '.lk-grid', '.lk-cell'], ['cherryscatter', '.cs-reels', '.cs-cell'],
  ['clusterpop', '.cp-board', null], ['tripleboost', '.tr-reels', '.tr-reel'],
];
const WIN_SCREEN = ['slots', 'gem3d', 'gemhd', 'girls', 'vaultrush', 'triple', 'tripleboost', 'lucky5', 'cherryscatter', 'clusterpop'];
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w = 1280, h = 800) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { const u = r.url().replace(/^https?:\/\/[^/]+/, ''); page.hits[u] = r.status(); });
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForTimeout(1800);
    return page;
  }
  const sheets = (page) => page.evaluate(() => ['feltskin', 'slotskin', 'slotwin'].filter((n) => document.querySelector(`link[rel="stylesheet"][href="css/${n}.css"]`)));

  // ---- felt ----
  for (const route of FELT_GAMES.concat(ROW_GAMES)) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('feltskin')) fail(`${route}: css/feltskin.css was not loaded (${loaded.join(',') || 'none'})`);
    const r = await page.evaluate(() => {
      const el = document.querySelector('.felt') || document.querySelector('.hl-row');
      if (!el) return null;
      const s = getComputedStyle(el);
      return { cls: el.className, img: s.backgroundImage, shadow: s.boxShadow };
    });
    if (!r) fail(`${route}: neither a .felt nor a .hl-row on the page`);
    else {
      if (!r.img.includes('felt-fibers.webp')) fail(`${route}: ${r.cls} does not paint the fiber tile (${r.img.slice(0, 80)})`);
      if (!r.shadow.includes('rgba(255, 214, 120')) fail(`${route}: ${r.cls} has no gold piping (${r.shadow.slice(0, 80)})`);
    }
    if (page.hits['/assets/felt-fibers.webp'] !== 200) fail(`${route}: assets/felt-fibers.webp came back ${page.hits['/assets/felt-fibers.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok(`felt: ${FELT_GAMES.length + ROW_GAMES.length} routes checked`);

  // ---- slot stage ----
  for (const [route, box, cell] of SMALL) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('slotskin')) fail(`${route}: css/slotskin.css was not loaded (${loaded.join(',') || 'none'})`);
    if (!loaded.includes('slotwin')) fail(`${route}: css/slotwin.css was not loaded`);
    const r = await page.evaluate(([b, c]) => {
      const el = document.querySelector(b);
      if (!el) return null;
      const s = getComputedStyle(el);
      const a = getComputedStyle(el, '::after');
      const k = c && document.querySelector(c);
      return { img: s.backgroundImage, after: a.content, trim: a.backgroundImage, cell: k ? getComputedStyle(k).boxShadow : null };
    }, [box, cell]);
    if (!r) fail(`${route}: no ${box} on the page`);
    else {
      if (!r.img.includes('backdrop-1280.webp')) fail(`${route}: ${box} does not paint the candy backdrop (${r.img.slice(0, 80)})`);
      if (r.after === 'none' || r.after === 'normal' || !r.trim.includes('repeating-linear-gradient')) fail(`${route}: ${box} has no candy-cane trim (${r.after}, ${r.trim.slice(0, 60)})`);
      if (cell && !(r.cell || '').includes('rgb(194, 48, 124)')) fail(`${route}: ${cell} has no plum lip (${(r.cell || '').slice(0, 80)})`);
    }
    // a win: the game sets `win` on the status line after the reels, and the stage must answer with its gold pulse (the adjacency is the contract)
    const pulse = await page.evaluate(([b]) => {
      const el = document.querySelector(b); const msg = el && el.nextElementSibling;
      if (!msg || !msg.classList.contains('dice-message')) return 'the status line does not follow the reels';
      const before = getComputedStyle(el).animationName;
      msg.className = 'dice-message win';
      const after = getComputedStyle(el).animationName;
      return before === 'none' && after === 'sk-win' ? 'ok' : `animation ${before} -> ${after}`;
    }, [box]);
    if (pulse !== 'ok') fail(`${route}: the win pulse (${pulse})`);
    if (page.hits['/assets/gumdropfalls/backdrop-1280.webp'] !== 200) fail(`${route}: the backdrop came back ${page.hits['/assets/gumdropfalls/backdrop-1280.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
    const narrow = await open(route, 320, 700);
    const sw = await narrow.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sw > 0) fail(`${route}: scrolls sideways by ${sw}px at 320`);
    await narrow.close();
  }
  ok(`slot stage: ${SMALL.length} routes checked (and the 320 px width of each)`);

  // ---- win screen ----
  async function banner(page) {
    return page.evaluate(async () => {
      const m = await import('/js/fx.js');
      m.winBanner('BIG WIN', 12500);
      await new Promise((r) => setTimeout(r, 400));
      const amt = document.querySelector('.bw-amount');
      const inner = document.querySelector('.bw-inner');
      if (!amt || !inner) return null;
      const s = getComputedStyle(amt);
      return { radius: parseFloat(s.borderTopLeftRadius), img: s.backgroundImage, stars: getComputedStyle(inner, '::after').content };
    });
  }
  for (const route of WIN_SCREEN) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('slotwin')) fail(`${route}: css/slotwin.css was not loaded`);
    const b = await banner(page);
    if (!b) fail(`${route}: the win banner did not open`);
    else {
      if (!(b.radius >= 50 && b.img.includes('linear-gradient'))) fail(`${route}: the win amount is not a pink plaque (radius ${b.radius}, ${b.img.slice(0, 50)})`);
      if (b.stars === 'none' || b.stars === 'normal') fail(`${route}: the win screen has no stars (${b.stars})`);
    }
    if (page.hits['/assets/gumdropfalls/sym/goldstar-144.webp'] !== 200) fail(`${route}: the gold star came back ${page.hits['/assets/gumdropfalls/sym/goldstar-144.webp']}`);
    await page.close();
  }
  ok(`win screen: ${WIN_SCREEN.length} slot routes checked`);

  // ---- negative ----
  {
    const page = await open('dice');
    const loaded = await sheets(page);
    if (loaded.includes('slotskin') || loaded.includes('slotwin')) fail(`dice loaded a slot sheet (${loaded.join(',')})`);
    const b = await banner(page);
    if (!b || b.radius >= 50 || b.img.includes('linear-gradient')) fail(`dice: the win banner changed (${JSON.stringify(b)})`);
    await page.close();
    for (const route of ['plinko', 'gumdropfalls']) {
      const p = await open(route);
      const l = await sheets(p);
      const wrong = route === 'plinko' ? l : l.filter((n) => n !== 'feltskin');
      if (wrong.length) fail(`${route} loaded ${wrong.join(',')}`);
      await p.close();
    }
    ok('negative: dice, plinko and gumdropfalls load only what they should');
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\nFAILED: ${failures.length}` : '\nstage-skin: ok');
  process.exit(failures.length ? 1 : 0);
});
