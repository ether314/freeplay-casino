// Finds an odds phrase, "N to M" (such as "pays 3 to 1" or "1,500 to 1"), split across two rendered lines on a game screen.
// A phrase split like that reads as "pays 3 to" then "1" on the next line (the Vision item "Keep N to 1 on one line", set 1372).
//   node tools/ui/odds-split.cjs                       every game route at 1280 and 390 px (default)
//   node tools/ui/odds-split.cjs --widths 390          one width (or 320,390 and so on)
//   node tools/ui/odds-split.cjs --ids acefirst,aces5  limit the routes (route ids as audit.cjs lists them)
//   node tools/ui/odds-split.cjs --report FILE         also write the findings to FILE, which ends in "DONE exit=N"
//   node tools/ui/odds-split.cjs --paytable            the open Paytable dialog of each route that has one (set 1381)
//   node tools/ui/odds-split.cjs --lobby --widths 390  the lobby tiles' descriptions (.tile-blurb), one page (set 1388)
//   node tools/ui/odds-split.cjs --halves 1/2         only the k-th of n parts of the route list, in order (set 1388)
// It reads each paragraph inside a game screen, word by word, with the Range rectangles, so a line break is measured, not
// guessed. The script exits 1 on any split. A fix is a copy change in the game's own file (a non-breaking space between the
// words, written as   in the source), which the games lane owns: name the file in the commit and log it in cross-lane.md.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; };
const list = (v) => String(v).split(',').map((x) => x.trim()).filter(Boolean);
const widths = opt('widths') ? list(opt('widths')).map(Number) : [1280, 390];
const reportFile = opt('report');
// --paytable: the Paytable dialog of each route that has one is read, instead of the screen's paragraphs
const PAYTABLE = argv.includes('--paytable');
// --lobby (item 1427): the lobby tiles' descriptions (.tile-blurb) instead of a game screen; one page, not one per route
const LOBBY = argv.includes('--lobby');

// item 1425: the no-odds list in the report, one line per family ("boostnames" and "boost" variants join their base)
const families = (list) => {
  const groups = new Map();
  for (const entry of list) {
    const [id, w] = entry.split('@');
    const key = id.replace(/boost$/, '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return [...groups.entries()].sort(([x], [y]) => x.localeCompare(y)).map(([k, v]) => `${k}: ${v.join(', ')}`);
};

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
  .split('\n').map((s) => s.trim()).filter(Boolean).filter((id) => !['lobby', 'progress', 'arcade', 'play-money'].includes(id));
if (opt('ids')) {
  const want = new Set(list(opt('ids')));
  const unknown = [...want].filter((x) => !ids.includes(x));
  if (unknown.length) { console.error(`unknown route id${unknown.length > 1 ? 's' : ''} for --ids: ${unknown.join(', ')} (audit.cjs list prints the route ids)`); process.exit(1); }
  ids = ids.filter((id) => want.has(id));
}

// Runs in the page: for each game paragraph, the words with the line each one starts on, then every "N to M" that spans two lines.
const SPLITS = (sel = '.game p, .game .hint') => {
  const out = [];
  let odds = 0; // every "N to M" phrase seen on the screen, split or not (set 1384, item 1422)
  const ODDS = /\d[\d,.]*\s+to\s+\d[\d,.]*/g; // "3 to 1", "4.33 to 1", "1,500 to 1" (a non-breaking space counts as a space)
  for (const el of document.querySelectorAll(sel)) {
    if (!el.offsetParent) continue;
    const words = [];
    let text = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const re = /\S+/g;
      let m;
      while ((m = re.exec(node.textContent))) {
        const r = document.createRange();
        r.setStart(node, m.index);
        r.setEnd(node, m.index + m[0].length);
        const rect = r.getClientRects()[0];
        if (!rect) continue;
        // a joined word (its non-breaking spaces) is split on the normal spaces only, so "3 to 1," is one word
        const token = m[0].replace(/ /g, ' ');
        if (text.length) text += ' ';
        words.push({ start: text.length, end: text.length + token.length, line: Math.round(rect.top), word: token });
        text += token;
      }
    }
    if (!words.length) continue;
    ODDS.lastIndex = 0;
    let mm;
    while ((mm = ODDS.exec(text))) {
      odds++;
      const s = mm.index, e = mm.index + mm[0].length;
      const covered = words.filter((w) => w.end > s && w.start < e);
      const lines = [...new Set(covered.map((w) => w.line))];
      if (lines.length > 1) out.push(`${mm[0]}  (${covered.map((w) => w.word).join(' ')})`);
    }
  }
  return { splits: out, odds };
};
// --halves k/n (item 1428): only the k-th of n runs of the route list, in order (323 routes: 1/2 is 162, 2/2 is 161)
if (opt('halves')) {
  const [k, n] = String(opt('halves')).split('/').map(Number);
  if (!(n >= 1 && k >= 1 && k <= n)) { console.error(`--halves wants k/n with 1 <= k <= n, got ${opt('halves')}`); process.exit(1); }
  const size = Math.ceil(ids.length / n);
  ids = ids.slice((k - 1) * size, k * size);
}
// --lobby reads one page, so the route list is the lobby alone
if (LOBBY) ids = ['lobby'];

(async () => {
  let code = 0;
  const lines = [];
  let browser;
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  try {
    browser = await chromium.launch({ ...chromiumOptions({ headlessShell: true }), args: ['--no-sandbox'] });
    let screens = 0;
    let paytables = 0;
    let noPaytable = 0;
    let lobbyTiles = 0;
    let lobbyOdds = 0;
    let lobbyNoOdds = 0; // item 1450: tile descriptions with no "N to M" phrase, counted (a count, not a finding)
    const noOdds = []; // game screens with no "N to M" phrase at all (item 1422): a count, not a finding
    for (const w of widths) {
      for (const id of ids) {
        const page = await browser.newPage({ viewport: { width: w, height: Math.round(w * 2.16) } });
        await page.goto(base + (LOBBY ? '#/' : '#/' + id), { waitUntil: 'load' });
        await page.waitForTimeout(500);
        if (PAYTABLE) {
          // --paytable: open the route's Paytable control (where it has one) and read the dialog; a route without one is skipped, and counted
          const clicked = await page.evaluate(() => {
            const e = [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim().toLowerCase() === 'paytable' && x.offsetParent !== null);
            if (e) e.click();
            return !!e;
          });
          if (!clicked) { noPaytable++; await page.close(); continue; }
          await page.waitForTimeout(600);
          const res = await page.evaluate(SPLITS, '[role="dialog"] p, [role="dialog"] li, [role="dialog"] td, [role="dialog"] .hint, [role="dialog"] .muted');
          const found = res.splits;
          paytables++;
          if (!res.odds) noOdds.push(id + '@' + w);
          for (const f of found) lines.push(`split    ${(id + '@' + w).padEnd(24)} Paytable: ${f} (an odds phrase breaks across two lines)`);
          await page.close();
          continue;
        }
        const res = await page.evaluate(SPLITS, LOBBY ? '.tile-blurb' : undefined);
        const found = res.splits;
        screens++;
        if (LOBBY) { lobbyTiles = await page.evaluate(() => [...document.querySelectorAll('.tile-blurb')].filter((e) => e.offsetParent).length); lobbyOdds = res.odds; lobbyNoOdds = await page.evaluate(() => [...document.querySelectorAll('.tile-blurb')].filter((e) => e.offsetParent && !/\d[\d,.]*\s+to\s+\d/.test(e.textContent)).length); }
        if (!res.odds) noOdds.push(id + '@' + w);
        for (const f of found) lines.push(`split    ${(id + '@' + w).padEnd(24)} ${f} (an odds phrase breaks across two lines)`);
        await page.close();
      }
    }
    const sorted = [...lines].sort();
    const where = LOBBY ? `${lobbyTiles} lobby tile descriptions (${lobbyOdds} "N to M" phrase(s)) at ${widths.join(', ')} px` : PAYTABLE ? `${paytables} Paytable dialogs (${noPaytable} routes without a Paytable control, skipped) at ${widths.join(', ')} px` : `${screens} game screens at ${widths.join(', ')} px`;
    sorted.push(lines.length ? `ODDS: ${lines.length} odds phrase(s) split across lines on ${where}` : `ODDS: clean (${where}; no "N to M" phrase breaks across a line)`);
    if (PAYTABLE) sorted.push(`NO-ODDS: ${noOdds.length} of ${paytables} Paytable dialogs have no "N to M" phrase (a count, not a finding)` + (noOdds.length ? '; listed in the report' : ''));
    if (LOBBY) sorted.push(`NO-ODDS: ${lobbyNoOdds} of ${lobbyTiles} lobby tile descriptions have no "N to M" phrase (a count, not a finding)`);
    if (!PAYTABLE && !LOBBY) sorted.push(`NO-ODDS: ${noOdds.length} of ${screens} game screens have no "N to M" phrase (a count, not a finding)` + (noOdds.length ? `; listed in the report` : ''));
    sorted.forEach((l) => console.log(l));
    code = lines.length ? 1 : 0;
    if (reportFile && reportFile !== true) fs.writeFileSync(reportFile, sorted.join('\n') + (noOdds.length ? '\nno odds phrase, by game family (boost variants folded in):\n' + families(noOdds).map((x) => '  ' + x).join('\n') : '') + `\nDONE exit=${code}\n`);
  } catch (e) {
    console.error('ODDS failed to run: ' + e.message);
    code = 2;
  } finally {
    if (browser) await browser.close();
    srv.close();
    process.exit(code);
  }
})();
