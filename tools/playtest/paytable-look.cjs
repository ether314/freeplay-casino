// Paytable look check (casino lane, 2026-12-25): opens the plain Paytable on each route in ROUTES (lobby ids whose Paytable is a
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
const ROUTES = [ // the lobby ids that open the plain Paytable (class "paytable" exactly): the 104 base games, plus the 104 boosted
// variants whose module reuses one of them (vault-boost reuses vault3d, reached as vaultrush), 208 in all. gem3d and gemhd are left out:
// their Paytable is the Gem Rush card (class "paytable gem-paytable" or its own), not the plain one.
  'balancebeam', 'balancebeamboost', 'balloonpump', 'balloonpumpboost', 'beadstring', 'beadstringboost', 'bitflip', 'bitflipboost', 'bracket',
  'bracketboost', 'bracketpick', 'bracketpickboost', 'bridgehands', 'bridgehandsboost', 'bucketpick', 'bucketpickboost', 'cardpair', 'cardpairboost',
  'chainreact', 'chainreactboost', 'cheapestroute', 'cheapestrouteboost', 'clusterpop', 'clusterpopboost', 'codebreaker', 'codebreakerboost', 'cointowers',
  'cointowersboost', 'colorruns', 'colorrunsboost', 'combolock', 'combolockboost', 'compasspick', 'compasspickboost', 'coupondice', 'coupondiceboost',
  'cyclecount', 'cyclecountboost', 'dartaim', 'dartaimboost', 'dialspread', 'dialspreadboost', 'dialwindow', 'dialwindowboost', 'dicedifference',
  'dicedifferenceboost', 'dicehands', 'dicehandsboost', 'diceorder', 'diceorderboost', 'dominochain', 'dominochainboost', 'dominolinks', 'dominolinksboost',
  'elevatorstops', 'elevatorstopsboost', 'evenoddsplit', 'evenoddsplitboost', 'fourdoors', 'fourdoorsboost', 'frogpond', 'frogpondboost', 'gapdice',
  'gapdiceboost', 'gapfill', 'gapfillboost', 'geartrain', 'geartrainboost', 'hailstone', 'hailstoneboost', 'hatcheck', 'hatcheckboost',
  'headsrow', 'headsrowboost', 'heapswaps', 'heapswapsboost', 'hintshop', 'hintshopboost', 'hotcold', 'hotcoldboost', 'ladderclimb',
  'ladderclimbboost', 'ladderrungs', 'ladderrungsboost', 'lanternrow', 'lanternrowboost', 'latincheck', 'latincheckboost', 'latticewalk', 'latticewalkboost',
  'linkup', 'linkupboost', 'longestclimb', 'longestclimbboost', 'lowdrop', 'lowdropboost', 'luckypairs', 'luckypairsboost', 'magicsquare',
  'magicsquareboost', 'mailboxmix', 'mailboxmixboost', 'mapcolors', 'mapcolorsboost', 'mirrordice', 'mirrordiceboost', 'mirrormaze', 'mirrormazeboost',
  'mirrorrun', 'mirrorrunboost', 'multiplierduo', 'multiplierduoboost', 'nextcard', 'nextcardboost', 'nimheaps', 'nimheapsboost', 'oddone',
  'oddoneboost', 'orbitmatch', 'orbitmatchboost', 'pairflip', 'pairflipboost', 'pairingdice', 'pairingdiceboost', 'pairingup', 'pairingupboost',
  'pancakesort', 'pancakesortboost', 'parkinglot', 'parkinglotboost', 'presswin', 'presswinboost', 'respinwheel', 'respinwheelboost', 'ringecho',
  'ringechoboost', 'rollingdie', 'rollingdieboost', 'roombooking', 'roombookingboost', 'ropeknots', 'ropeknotsboost', 'ropeslides', 'ropeslidesboost',
  'roundrobin', 'roundrobinboost', 'rundice', 'rundiceboost', 'scratchsix', 'scratchsixboost', 'sealedbid', 'sealedbidboost', 'seatingchart',
  'seatingchartboost', 'secondhigh', 'secondhighboost', 'slidepuzzle', 'slidepuzzleboost', 'spreaddice', 'spreaddiceboost', 'stablematch', 'stablematchboost',
  'stacksort', 'stacksortboost', 'subsetsum', 'subsetsumboost', 'sumedge', 'sumedgeboost', 'switchgrid', 'switchgridboost', 'symmetrygrid',
  'symmetrygridboost', 'tangle', 'tangleboost', 'threedoors', 'threedoorsboost', 'tidepools', 'tidepoolsboost', 'tightrope', 'tightropeboost',
  'tileflip', 'tileflipboost', 'tilematch', 'tilematchboost', 'tilespiral', 'tilespiralboost', 'towermoves', 'towermovesboost', 'trackpick',
  'trackpickboost', 'treasuredig', 'treasuredigboost', 'treeheight', 'treeheightboost', 'tugofwar', 'tugofwarboost', 'twinwheels', 'twinwheelsboost',
  'urndraw', 'urndrawboost', 'vaultboost', 'vaultrush', 'waterjugs', 'waterjugsboost', 'weighingscale', 'weighingscaleboost', 'zigzag',
  'zigzagboost',
];
// PT_BATCH=i/n runs the i-th of n equal slices of ROUTES (0-based), to keep each sandbox run under its time limit; unset runs them all.
// A malformed PT_BATCH is an error, never an empty run that passes.
const [BATCH_I, BATCH_N] = (process.env.PT_BATCH || "0/1").split("/").map(Number);
if (!Number.isInteger(BATCH_I) || !Number.isInteger(BATCH_N) || BATCH_N < 1 || BATCH_I < 0 || BATCH_I >= BATCH_N) {
  console.log(`FAIL: PT_BATCH must be i/n with integers 0 <= i < n, got "${process.env.PT_BATCH}"`);
  process.exit(1);
}
const PICKED = ROUTES.slice(Math.ceil(ROUTES.length * BATCH_I / BATCH_N), Math.ceil(ROUTES.length * (BATCH_I + 1) / BATCH_N));
if (!PICKED.length) { console.log('FAIL: PT_BATCH selects no routes'); process.exit(1); }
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
  if (!checked) { failed = true; console.log('FAIL: no plain Paytable found on any route'); }
  if (errors.length) { failed = true; console.log('page errors: ' + errors.slice(0, 5).join(' | ')); }
  process.exit(failed ? 1 : 0);
});
