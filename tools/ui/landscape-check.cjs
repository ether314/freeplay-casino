// Checks every route at two phones held sideways (844 by 390 px and 667 by 375 px), for three things:
//   SIDEWAYS  the page scrolls sideways (scrollWidth above the viewport width);
//   BELOW     the main action button (Roll, Spin, Deal, ...) ends below the viewport's bottom edge;
//   CLOSE     the Close button of "Your numbers" or a Paytable cannot be brought into view by scrolling
//             the dialog (checked after scrollIntoView, so a dialog that scrolls passes).
// Usage: node tools/ui/landscape-check.cjs [--viewports 320x568]
// Exits 1 when any finding row is printed (LOBBY rows are measurements and never fail the run). The BELOW rows of table games are recorded as limits in the lane notes,
// not fixed by changing the game's layout.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
// --viewports 320x568,390x844 replaces the two landscape sizes (the smallest portrait phone is 320 by 568)
const VIEWPORTS = process.argv.includes('--viewports')
  ? process.argv[process.argv.indexOf('--viewports') + 1].split(',').map((v) => { const [w, h] = v.split('x').map(Number); return { width: w, height: h }; })
  : [{ width: 844, height: 390 }, { width: 667, height: 375 }];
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
// the lobby ('' is the hash-less lobby route) is checked too, first
// --ids a,b limits the run to those routes ('lobby' is the empty route); without it, every route
const ids = process.argv.includes('--ids')
  ? process.argv[process.argv.indexOf('--ids') + 1].split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim())).filter((s, i, a) => s !== undefined && a.indexOf(s) === i)
  : [''].concat(execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean));

const FIND = (label) => `[...document.querySelectorAll('button, a')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === '${label}')`;
const ACTIONS = `['roll','spin','deal','draw','flip','play','walk','pick','start','bet','race','start race','call','launch','drop','drop a ball','drop a coin','buy card','rip pack']`;  // set 1507: the same labels as fold-check.cjs (Call, Drop, Launch, Rip pack, Buy card, Start race were missing)

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  const counts = { sideways: 0, below: 0, close: 0, dialogs: 0, screens: 0 };
  const jobs = [];
  for (const vp of VIEWPORTS) for (const id of ids) jobs.push({ vp, id });
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const { vp, id } = jobs[next++];
      // a fresh page per route: a page reused across routes keeps the last route's tall elements (M2: blackjackboost read 698 px)
      const pg = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(1000);
      // set 1386: wait for the route's own screen (and a short settle) before measuring; with several pages open at once a route's first layout could lag the fixed 1 s wait (blackjackboost read 642 px in a full sweep, 0 px alone)
      await pg.waitForSelector('.game, .tile', { timeout: 6000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const tag = `${id || 'lobby'} ${vp.width}x${vp.height}`;
      if (id === '') {
        // the lobby: where its first game tile starts, and whether its PLAY line is in the first screen
        const first = await pg.evaluate(() => {
          const t = [...document.querySelectorAll('.tile')].find((e) => e.offsetParent !== null);
          if (!t) return null;
          const r = t.getBoundingClientRect();
          const play = t.querySelector('.tile-play');
          const pr = play ? play.getBoundingClientRect() : null;
          return { top: Math.round(r.top), playBottom: pr ? Math.round(pr.bottom) : null };
        });
        rows.push(`LOBBY    ${tag} first tile top ${first ? first.top : 'none'} px, its PLAY bottom ${first && first.playBottom !== null ? first.playBottom : 'none'} px (viewport ${vp.height})`);
      }
      counts.screens++;
      const side = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (side > 1) { counts.sideways++; rows.push(`SIDEWAYS ${tag} scrolls ${side} px sideways`); }
      const below = await pg.evaluate(`(() => { const acts = ${ACTIONS}; const b = [...document.querySelectorAll('button')].find((e) => e.offsetParent !== null && acts.includes(e.textContent.trim().toLowerCase())); if (!b) return null; const r = b.getBoundingClientRect(); return { label: b.textContent.trim(), bottom: Math.round(r.bottom) }; })()`);
      if (below && below.bottom > vp.height) { counts.below++; rows.push(`BELOW    ${tag} ${below.label} bottom ${below.bottom} px (viewport ${vp.height})`); }
      for (const label of ['your numbers', 'paytable']) {
        const has = await pg.evaluate(`!!(${FIND(label)})`);
        if (!has) continue;
        await pg.evaluate(`${FIND(label)}.click()`);
        await pg.waitForTimeout(300);
        const hasDialog = await pg.evaluate(() => !!document.querySelector('[role="dialog"]'));
        if (!hasDialog) continue;
        counts.dialogs++;
        const reach = await pg.evaluate(() => {
          const d = document.querySelector('[role="dialog"]');
          const close = [...d.querySelectorAll('button')].find((e) => e.textContent.trim().toLowerCase() === 'close');
          if (!close) return { found: false };
          close.scrollIntoView({ block: 'end' });
          const r = close.getBoundingClientRect();
          return { found: true, bottom: Math.round(r.bottom), top: Math.round(r.top), vh: window.innerHeight };
        });
        if (reach.found && (reach.bottom > reach.vh || reach.top < 0)) { counts.close++; rows.push(`CLOSE    ${tag} ${label} Close out of reach (top ${reach.top}, bottom ${reach.bottom}, viewport ${reach.vh})`); }
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(200);
      }
      await pg.close();
    }

  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort();
  for (const r of rows) console.log(r);
  console.log(`screens ${counts.screens} (${VIEWPORTS.length} phone sizes); sideways ${counts.sideways}; main action below the viewport ${counts.below}; dialogs opened ${counts.dialogs}, Close out of reach ${counts.close}`);
  const findings = rows.filter((r) => !r.startsWith('LOBBY')); // LOBBY rows are measurements, not findings
  process.exit(findings.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
