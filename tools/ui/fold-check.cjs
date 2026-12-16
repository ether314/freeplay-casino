// Two measurements on every game screen at 390 by 844 px (a phone's first screen):
//   1. The main action button (Roll, Spin, Deal, Draw, Flip, Play, Walk, Pick, Start or Bet) must end above
//      the fold: its bottom edge at or above 844 px. Each route whose button is lower is printed as FOLD.
//   2. The gap from whatever sits directly above the first stage (a picture, reel, board or table) to the top
//      of the stage must be 8 to 24 px: the game header, or a pick row. Each route outside that band is printed as GAP.
// Usage: node tools/ui/fold-check.cjs [--gap-min 8] [--gap-max 24] [--clearance 8]
// --clearance N (set 724, 2026-12-08): also prints CLEAR for each route whose action button ends within N px of the fold, so a
// button that is on screen but touches the bottom edge (no room for the phone's own browser bar) is listed. Off unless given.
// Exits 1 when any route is printed. A route with no action button or no stage is counted as skipped.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? Number(process.argv[process.argv.indexOf(name) + 1]) : dflt);
const CLEARANCE = arg('--clearance', 0);
const GAP_MIN = arg('--gap-min', 8), GAP_MAX = arg('--gap-max', 24), FOLD = arg('--height', 844), WIDTH = arg('--width', 390);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
// --ids a,b limits the run to those routes ('lobby' is the empty route); without it, every route
const ALL_IDS = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// An id that `audit.cjs list` does not print is refused (exit 1), not measured: a wrong list must not print clean.
const idsArg = process.argv.includes('--ids') ? process.argv[process.argv.indexOf('--ids') + 1].split(',').map((s) => s.trim()).filter(Boolean) : null;
const unknownIds = idsArg ? idsArg.filter((s) => s !== 'lobby' && !ALL_IDS.includes(s)) : [];
if (unknownIds.length) {
  console.error(`unknown route id${unknownIds.length > 1 ? 's' : ''} for --ids: ${unknownIds.join(', ')} (audit.cjs list prints the route ids)`);
  process.exit(1);
}
const ids = idsArg ? idsArg.map((s) => (s === 'lobby' ? '' : s)) : ALL_IDS;

const MEASURE = `(() => {
  const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 0;
  // Added 2026-12-03 (ui lane, block 995 item 5): Call, Launch, Drop a ball, Drop a coin and Start race were not measured, so Coin Pusher's Drop a
  // coin sat 48 px below the fold while this check reported none, and Bingo's Call and Marble Race's Start race were missed the same way.
  // Added 2026-12-03 (ui lane, block 1013 item 1): Race (Dice Race and Dice Race Boost) was not measured, so those two routes were skipped.
  // Added 2026-12-03 (ui lane, block 1016 item 1): Plinko's button reads "Drop", which no entry matched, so Plinko and Plinko Boost had no measured action button.
  // Added 2026-12-04 (ui lane, block 1179 item 1): "Buy card" (Scratch Card and Scratch Card Boost) matched no entry, so both routes were skipped and
  // "0 folds" hid Scratch Card Boost's button at 850 px, 6 px below the fold at 390 by 844.
  const ACTIONS = ['roll', 'spin', 'deal', 'draw', 'flip', 'play', 'walk', 'pick', 'start', 'bet', 'race', 'start race', 'call', 'launch', 'drop', 'drop a ball', 'drop a coin', 'buy card', 'rip pack'];  // set 1615: Pack Rip's main button reads "Rip pack"
  //
  const btn = [...document.querySelectorAll('button')].find((e) => vis(e) && ACTIONS.includes(e.textContent.trim().toLowerCase()));
  // set 1587: the lobby has no action button, so its first game tile's Play link is measured (the lobby's first action)
  const tile = !btn ? [...document.querySelectorAll('.tile-play')].find(vis) : null;
  // set 1610: a game whose play is its board (Gem Swap's gems, Penalty's zones) has no action button; its last cell is measured instead
  // set 1628: a list page (progress, arcade, play-money) has no action, so its first visible control is measured (printed as 'page: first control')
  const pageCtl = !btn && !tile && ![...document.querySelectorAll('.gw-cell, .pen-zone')].some(vis) ? [...document.querySelectorAll('.pg-page a, .pg-page button, .arcade-page a, .arcade-page button, .pm-page a, .pm-page button')].find(vis) : null;
  const boardCell = !btn && !tile ? [...document.querySelectorAll('.gw-cell, .pen-zone')].filter(vis).pop() : null;
  const stage = [...document.querySelectorAll('.ck-screen, .cf-screen, .mn-screen, .dt-felt, .dice-felt')].find(vis);
  // the gap is to whatever sits directly above the stage: the game header, or a pick row between them
  // by position, not DOM order: a reordered screen (a flex column with CSS order, sets 1666 and 1667) puts the bet bar
  // between the header and the stage, and the nearest element above the stage is the one whose bottom is lowest
  // among those that end at or above the stage's top
  let above = null;
  if (stage && stage.parentElement) {
    const top = stage.getBoundingClientRect().top;
    for (const el of stage.parentElement.children) {
      if (el === stage || !vis(el)) continue;
      const b = el.getBoundingClientRect().bottom;
      if (b <= top + 1 && (!above || b > above.getBoundingClientRect().bottom)) above = el;
    }
  }
  return {
    button: btn ? { label: btn.textContent.trim(), bottom: Math.round(btn.getBoundingClientRect().bottom) } : pageCtl ? { label: 'page: first control', bottom: Math.round(pageCtl.getBoundingClientRect().bottom) } : boardCell ? { label: 'board: last cell', bottom: Math.round(boardCell.getBoundingClientRect().bottom) } : tile ? { label: 'tile: ' + tile.textContent.trim().slice(0, 20), bottom: Math.round(tile.getBoundingClientRect().bottom) } : null,
    hero: (() => { const hc = [...document.querySelectorAll('.hero-card')].find(vis); return hc ? Math.round(hc.getBoundingClientRect().bottom) : null; })(),
    jump: (() => { const j = [...document.querySelectorAll('.jump-chip')].find(vis); return j ? Math.round(j.getBoundingClientRect().bottom) : null; })(),
    gap: above && stage ? Math.round(stage.getBoundingClientRect().top - above.getBoundingClientRect().bottom) : null,
    above: above ? String(above.className).slice(0, 24) : null,
  };
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: WIDTH, height: FOLD } });
    // set 1683: --seed-recent stores four game ids in freeplay.recent before the scripts run, so the lobby's Recently played chips render.
    if (process.argv.includes('--seed-recent')) await pg.addInitScript(() => { try { localStorage.setItem('freeplay.recent', JSON.stringify(['packrip', 'keno', 'dice', 'slots'])); } catch (e) { /* private window */ } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      // 1200 ms (was 400): with six pages at once a slow route was measured before its button drew, so Bingo's Call was missed on the full run.
      await pg.waitForTimeout(1200);
      let r = await pg.evaluate(MEASURE);
      // cross-lane change (games lane, 2026-12-16): a route whose button was not drawn yet is measured again, up to four more times a second apart,
      // so a slow page under load is not reported as NO-BUTTON (the name changed from run to run: hilo, hiloboost, dicerace, sumtoten)
      for (let again = 0; again < 4 && !r.button; again++) { await pg.waitForTimeout(1000); r = await pg.evaluate(MEASURE); }
      rows.push({ id, r });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let folds = 0, gaps = 0, clear = 0, withButton = 0, withGap = 0;
  for (const { id, r } of rows) {
    if (r.button) {
      withButton++;
      // set 1588: the lobby's first tile is a list entry below its hero by design (set 1587), so it is printed as TILE and is not a fold
      if (r.button.label.startsWith('tile:') && r.button.bottom > FOLD) { console.log(`TILE ${id.padEnd(20)} ${r.button.label} bottom ${r.button.bottom} px (fold ${FOLD}, accepted: a list entry); hero card bottom ${r.hero} px; first jump chip bottom ${r.jump} px`); }
      else if (r.button.bottom > FOLD) { folds++; console.log(`FOLD ${id.padEnd(20)} ${r.button.label} bottom ${r.button.bottom} px (fold ${FOLD})`); }
      else if (CLEARANCE && FOLD - r.button.bottom < CLEARANCE) { clear++; console.log(`CLEAR ${id.padEnd(20)} ${r.button.label} bottom ${r.button.bottom} px, ${FOLD - r.button.bottom} px to the fold (minimum ${CLEARANCE})`); }
    }
    // set 1601: a route with no measured action button is named, so the count of measured buttons is not read as a pass for those routes
    if (!r.button) console.log(`NO-BUTTON ${id}`);
    if (r.gap !== null) {
      withGap++;
      if (r.gap < GAP_MIN || r.gap > GAP_MAX) { gaps++; console.log(`GAP  ${id.padEnd(20)} ${r.above} to stage ${r.gap} px (band ${GAP_MIN} to ${GAP_MAX})`); }
    }
  }
  console.log(`routes ${ids.length}; action buttons measured ${withButton}; folds ${folds}; stages measured ${withGap}; gaps above the stage outside the band ${gaps}${CLEARANCE ? `; buttons closer than ${CLEARANCE} px to the fold ${clear}` : ''}`);
  process.exit(folds || gaps || clear ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
