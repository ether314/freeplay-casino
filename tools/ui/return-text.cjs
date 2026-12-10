// Compares the return a game screen states in its header ("102% return") with the returns its text
// states elsewhere. Three modes:
//   node tools/ui/return-text.cjs             header vs the body note, on every route (default)
//   node tools/ui/return-text.cjs --paytable  header vs the figures in each game's Paytable dialog
//   node tools/ui/return-text.cjs --lobby     header vs the "N% return" each lobby tile states
// A figure is compared with the header at the header's own precision: a header of "96%" agrees with a
// figure of 96.15, and a header of "101.99%" must match a figure of 101.99 to two places. A figure that
// rounds differently is printed as a MISMATCH. The script exits 1 on any mismatch.
// Routes without a header return (the cashier and other non-game screens) are skipped and counted. A
// fix is a copy change in the game's own file, which the games lane owns: name the file in the commit.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const MODE = process.argv.includes('--paytable') ? 'paytable' : process.argv.includes('--lobby') ? 'lobby' : 'header';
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
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// --ids a,b limits the routes (route ids as audit.cjs lists them); without it, every route
let idsFilter = process.argv.includes('--ids') ? new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim())) : null;
if (idsFilter) {
  // an id that `audit.cjs list` does not print is refused (exit 1); 'lobby' is allowed, as in audit.cjs
  const unknownIds = [...idsFilter].filter((x) => x !== 'lobby' && !ids.includes(x));
  if (unknownIds.length) {
    console.error(`unknown route id${unknownIds.length > 1 ? 's' : ''} for --ids: ${unknownIds.join(', ')} (audit.cjs list prints the route ids)`);
    process.exit(1);
  }
}
if (idsFilter) ids = ids.filter((id) => idsFilter.has(id));

// The first visible "Paytable" control on the page; written as page code so it can be used in evaluate.
const PAYTABLE_FIND = `[...document.querySelectorAll('button, a')].find((e) => e.textContent.trim().toLowerCase() === 'paytable' && e.offsetParent !== null)`;
const HEADER_READ = () => {
  const header = document.querySelector('.game-head');
  const h = header && header.innerText.match(/(\d+(?:\.\d+)?)%\s*return/i);
  return h ? h[1] : null;
};
// The page's text without its header: the header's "N% return" is compared on its own.
const BODY_TEXT = () => {
  const root = document.querySelector('main') || document.body;
  const head = root.querySelector('.game-head');
  let t = root.innerText;
  if (head) t = t.split(head.innerText).join('');
  return t;
};
// The returns a text states, as figures: "returns 96%", "return is about 96%", "return exactly 102%", "a return of 96%",
// "pays exactly 96%" and "a 96% return". A range, "between N% and M%", gives both ends. A figure with no "return" before it
// (such as "96.13% on at least one tail") is not read here; it is checked by hand (item 0c).
const RET = /returns?\s+(?:is\s+|of\s+)?(?:about\s+|around\s+|roughly\s+|exactly\s+)?/.source;
const NUM = /(\d+(?:\.\d+)?)%/.source;
const RANGE = new RegExp(RET + /between\s+/.source + NUM + /\s+and\s+/.source + NUM, 'gi');
const ONE = new RegExp(RET + NUM, 'gi');
const returnFigures = (text) => {
  const out = [];
  for (const m of text.matchAll(RANGE)) out.push(m[1], m[2]);
  for (const m of text.matchAll(ONE)) out.push(m[1]);
  for (const m of text.matchAll(/pays\s+exactly\s+(\d+(?:\.\d+)?)%/gi)) out.push(m[1]);
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)%\s+return\b/gi)) out.push(m[1]);
  return out;
};

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();

  // Lobby mode: read each tile's figure first; only the games whose tile states a return are compared.
  let tileFigure = {};
  let tileCount = 0;
  if (MODE === 'lobby' || MODE === 'paytable') {
    const lp = await b.newPage({ viewport: { width: 390, height: 844 } });
    await lp.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await lp.waitForTimeout(500);
    const tiles = await lp.evaluate(() => [...document.querySelectorAll('.tile')].map((t) => {
      const m = t.innerText.match(/(\d+(?:\.\d+)?)%\s*return/i);
      return { id: (t.getAttribute('href') || '').replace(/^#\//, ''), figure: m ? m[1] : null };
    }));
    await lp.close();
    tileCount = tiles.length;
    for (const t of tiles) if (t.figure !== null) tileFigure[t.id] = t.figure;
    if (MODE === 'lobby') ids = Object.keys(tileFigure);
  }

  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      let r;
      if (MODE === 'header') {
        const header = await pg.evaluate(HEADER_READ);
        const bodyText = await pg.evaluate(BODY_TEXT);
        r = { header, body: returnFigures(bodyText) };
      } else if (MODE === 'lobby') {
        // A page that has not drawn its header yet reads as "no return" (set 1831: Triple Seven, one run only).
        // One retry after a short wait keeps such a load from being reported as a finding.
        let header = await pg.evaluate(HEADER_READ);
        if (header === null) { await pg.waitForTimeout(1200); header = await pg.evaluate(HEADER_READ); }
        // Where the header states a return, the tile is checked against it. Where it does not, the tile is
        // checked against the return the screen's note states, and a screen that states none is reported.
        r = header !== null
          ? { header, body: [tileFigure[id]], tile: tileFigure[id] }
          : { header: null, body: returnFigures(await pg.evaluate(BODY_TEXT)), tile: tileFigure[id], fallback: true };
      } else {
        const header = await pg.evaluate(HEADER_READ);
        const hasButton = await pg.evaluate(`!!(${PAYTABLE_FIND})`);
        const ref = header !== null ? header : tileFigure[id] || null;
        r = { header: ref, refFrom: header !== null ? 'header' : 'tile', body: [], opened: false, hasButton };
        // The dialog opens whenever its control exists; a screen with no header return is compared with its note (below).
        r.noteBody = returnFigures(await pg.evaluate(BODY_TEXT));
        if (hasButton) {
          await pg.evaluate(`${PAYTABLE_FIND}.click()`);
          await pg.waitForTimeout(300);
          const dialog = await pg.evaluate(() => {
            const d = document.querySelector('[role="dialog"]');
            return d ? d.innerText : '';
          });
          await pg.keyboard.press('Escape');
          await pg.waitForTimeout(100);
          r.body = returnFigures(dialog);
          r.opened = true;
        }
      }
      rows.push({ id, r });
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  let withHeader = 0, checked = 0, mismatches = 0, opened = 0, noHeader = 0, otherBets = 0;
  let noneOnScreen = 0, fallbackChecked = 0, noFigure = 0, openedNoHeader = 0;
  // A figure is compared at the coarser of the two precisions, so a tile's "102%" agrees with a header's 101.96.
  const decimals = (s) => (String(s).split('.')[1] || '').length;
  const agrees = (ref, v) => {
    const dp = Math.min(decimals(ref), decimals(v));
    return Number(v).toFixed(dp) === Number(ref).toFixed(dp);
  };
  // A screen's headline return must match at least one figure its note states. A note can also give the
  // returns of other bets (Sic Bo's single number, 92.13%, beside its small and big, 97.22%); those are
  // counted, not compared. A headline that matches none of the note's figures is a mismatch.
  const judge = (id, ref, values, label) => {
    checked += values.length;
    if (!values.some((v) => agrees(ref, v))) {
      mismatches++;
      console.log(`MISMATCH ${id.padEnd(22)} ${label} ${ref}%  note states ${values.join('%, ')}%`);
      return;
    }
    otherBets += values.filter((v) => !agrees(ref, v)).length;
  };
  // With no header return, each Paytable figure must agree with one figure the screen's note states.
  const judgeNote = (id, values, notes) => {
    if (values.length === 0) { noFigure++; console.log(`PAYTABLE STATES NO RETURN ${id}`); return; }
    if (notes.length === 0) { noFigure++; console.log(`NO NOTE RETURN TO COMPARE ${id.padEnd(18)} paytable ${values.join('%, ')}%`); return; }
    checked += values.length;
    for (const v of values) {
      if (!notes.some((n) => agrees(v, n))) {
        mismatches++;
        console.log(`MISMATCH ${id.padEnd(22)} paytable ${v}%  note states ${notes.join('%, ')}%`);
      }
    }
  };
  for (const { id, r } of rows) {
    if (MODE === 'lobby' && r.fallback) {
      noHeader++;
      if (r.body.length === 0) { noneOnScreen++; console.log(`NO RETURN ON SCREEN ${id.padEnd(18)} tile ${tileFigure[id]}%`); continue; }
      fallbackChecked += r.body.length;
      judge(id, tileFigure[id], r.body, 'tile');
      continue;
    }
    if (MODE === 'paytable' && r.header === null) {
      if (r.opened) { opened++; openedNoHeader++; judgeNote(id, r.body, r.noteBody || []); }
      noHeader++;
      continue;
    }
    if (r.header === null) { noHeader++; continue; }
    withHeader++;
    if (r.opened) opened++;
    if (r.body.length) judge(id, r.header, r.body, MODE === 'lobby' ? 'tile' : (r.refFrom || 'header'));
  }
  if (MODE === 'lobby') {
    console.log(`lobby tiles ${tileCount}; tiles stating a return ${ids.length}; compared with the header ${checked - fallbackChecked}; compared with the note ${fallbackChecked} (${noHeader} screens have no header return); screens with no return at all ${noneOnScreen}; other bets' figures in notes ${otherBets}; mismatches ${mismatches}`);
  } else if (MODE === 'paytable') {
    // A route with no Paytable control checks nothing, so the report names those routes (all of them up to 12).
    const noControl = rows.filter((x) => x.r && x.r.hasButton === false).map((x) => x.id);
    console.log(`routes ${ids.length}; with a header return ${withHeader}; Paytables opened ${opened} (${openedNoHeader} with no header return, compared with the note); Paytable returns checked ${checked}; other bets' figures ${otherBets}; no figure to compare ${noFigure}; mismatches ${mismatches}`);
    console.log(`without a Paytable control (nothing checked there): ${noControl.length}${noControl.length && noControl.length <= 12 ? ': ' + noControl.join(' ') : ''}`);
  } else {
    console.log(`routes ${ids.length}; with a header return ${withHeader}; body returns checked ${checked}; other bets' figures ${otherBets}; mismatches ${mismatches}`);
  }
  process.exit(mismatches ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
