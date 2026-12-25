// Paytable look check (casino lane, 2026-12-25), about a minute: opens the plain Paytable on each route in ROUTES (games whose Paytable is a
// plain paytable) at 320 and 390 px and checks that css/paytable.css is loaded, the header is a gold band, the symbol pictures carry the brass
// frame (when the table has a picture), and the table fits its card with no sideways scroll. A missing Paytable button or dialog is a failure.
// Usage: node tools/playtest/paytable-look.cjs [screenshotDir]   (run from the repo root; needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'paytable-look-'));
const ROUTES = [ // every lobby game whose Paytable is the plain paytable (class "paytable" exactly), 105 of them
  'balancebeam', 'balloonpump', 'beadstring', 'bitflip', 'bracket', 'bracketpick', 'bridgehands', 'bucketpick', 'cardpair', 'chainreact',
  'cheapestroute', 'clusterpop', 'codebreaker', 'cointowers', 'colorruns', 'combolock', 'compasspick', 'coupondice', 'cyclecount', 'dartaim',
  'dialspread', 'dialwindow', 'dicedifference', 'dicehands', 'diceorder', 'dominochain', 'dominolinks', 'elevatorstops', 'evenoddsplit', 'fourdoors',
  'frogpond', 'gapdice', 'gapfill', 'geartrain', 'gem3d', 'hailstone', 'hatcheck', 'headsrow', 'heapswaps', 'hintshop',
  'hotcold', 'ladderclimb', 'ladderrungs', 'lanternrow', 'latincheck', 'latticewalk', 'linkup', 'longestclimb', 'lowdrop', 'luckypairs',
  'magicsquare', 'mailboxmix', 'mapcolors', 'mirrordice', 'mirrormaze', 'mirrorrun', 'multiplierduo', 'nextcard', 'nimheaps', 'oddone',
  'orbitmatch', 'pairflip', 'pairingdice', 'pairingup', 'pancakesort', 'parkinglot', 'presswin', 'respinwheel', 'ringecho', 'rollingdie',
  'roombooking', 'ropeknots', 'ropeslides', 'roundrobin', 'rundice', 'scratchsix', 'sealedbid', 'seatingchart', 'secondhigh', 'slidepuzzle',
  'spreaddice', 'stablematch', 'stacksort', 'subsetsum', 'sumedge', 'switchgrid', 'symmetrygrid', 'tangle', 'threedoors', 'tidepools',
  'tightrope', 'tileflip', 'tilematch', 'tilespiral', 'towermoves', 'trackpick', 'treasuredig', 'treeheight', 'tugofwar', 'twinwheels',
  'urndraw', 'vaultrush', 'waterjugs', 'weighingscale', 'zigzag',
];
// PT_BATCH=i/n runs the i-th of n equal slices of ROUTES (0-based), to keep each sandbox run under its time limit; unset runs them all
const [BATCH_I, BATCH_N] = (process.env.PT_BATCH || "0/1").split("/").map(Number);
const PICKED = ROUTES.slice(Math.ceil(ROUTES.length * BATCH_I / BATCH_N), Math.ceil(ROUTES.length * (BATCH_I + 1) / BATCH_N));
const SIZES = [[320, 640], [390, 844]];
const PLAIN = '.modal .paytable[class="paytable"]';
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  let failed = false;
  let checked = 0;
  try {
    fs.mkdirSync(outDir, { recursive: true });
    for (const [W, H] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      for (const id of PICKED) {
        const pg = await ctx.newPage();
        pg.on('pageerror', (e) => errors.push(String(e.message)));
        await pg.goto(base + '#/' + id, { waitUntil: 'load' });
        const opened = await pg.getByText('Paytable', { exact: true }).first().click().then(() => true, () => false);
        if (!opened) { failed = true; console.log(`FAIL ${id} at ${W}: the Paytable button was not found or clicked`); await pg.close(); continue; }
        await pg.waitForTimeout(1500);
        const r = await pg.evaluate((sel) => {
          const t = document.querySelector(sel);
          if (!t) return null;
          const th = t.querySelector('thead th');
          const img = t.querySelector('img:not(.pt-sprite)');
          const card = t.getBoundingClientRect();
          const tbl = t.querySelector('table').getBoundingClientRect();
          return {
            sheet: !!document.querySelector('link[href*="paytable.css"]'),
            band: th ? getComputedStyle(th).backgroundImage.includes('gradient') : false,
            frame: img ? getComputedStyle(img).boxShadow !== 'none' : null, // null: no picture on this table, so the frame is not checked
            fits: tbl.right <= card.right + 1 && tbl.left >= card.left - 1 && t.scrollWidth <= t.clientWidth + 1,
          };
        }, PLAIN);
        if (!r) { failed = true; console.log(`FAIL ${id} at ${W}: no plain Paytable dialog opened`); await pg.close(); continue; }
        checked++;
        await pg.screenshot({ path: path.join(outDir, `paytable-${id}-${W}.png`) });
        const bad = Object.entries(r).filter(([k, v]) => k !== 'sheet' && k !== 'frame' && !v).map(([k]) => k);
        if (r.frame === false) bad.push('frame');
        if (r.frame === null) console.log(`note: ${id} at ${W}: no picture in the table, brass frame not checked`);
        if (!r.sheet || bad.length) { failed = true; console.log(`FAIL ${id} at ${W}: sheet=${r.sheet} failing=${bad.join(',') || 'none'}`); }
        else console.log(`ok: ${id} at ${W}: gold band, brass frames and fit`);
        await pg.close();
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (!checked && PICKED.length) { failed = true; console.log('FAIL: no plain Paytable found on any route'); }
  if (errors.length) { failed = true; console.log('page errors: ' + errors.slice(0, 5).join(' | ')); }
  process.exit(failed ? 1 : 0);
});
