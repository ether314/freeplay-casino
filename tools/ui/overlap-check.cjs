// Checks that no two visible controls on a route overlap. For each route it takes every visible
// button, link, input, select and textarea (and any [role=button]), measures its box, and reports each
// pair of controls whose boxes intersect by more than 2 px in both directions. A control inside another
// control (a button in a link, say) is not a pair; neither is a control and a label it is named by.
//
// Usage: node tools/ui/overlap-check.cjs [--ids a,b] [--width 844] [--height 390]
//   --ids     limits the run to those routes ('lobby' is the empty route); without it, every route
//   --width   and --height set the viewport (default 390 by 844, a phone held upright)
//   --filter  NAME  clicks the lobby filter chip starting with NAME before the lobby is measured (set 1899)
//   --seed-recent  stores four game ids in localStorage freeplay.recent before the run, so the lobby's
//             Recently played chips render (a fresh page has none). Added in set 1681.
// Prints one OVERLAP row per pair and a summary line. Exits 1 when any pair overlaps, 0 otherwise.
// Added in set 1569 of the ui lane: the landscape check measures sideways scroll and reach, not overlap,
// so it could not see the keno bet row described in the Blocked item (queue 1343).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
// --check-keys: scans this file's KNOWN_OVERLAPS blocks for a route or a property name written twice. A repeated name in an object
// literal is not an error in JavaScript: the later list silently replaces the earlier one (set 1658 found this in the 667 by 375 block).
// The check reads the source, runs before any browser starts, and exits 1 on a repeat.
if (process.argv.includes('--check-keys')) {
  const src = fs.readFileSync(__filename, 'utf8').split('\n');
  const repeats = [];
  for (let i = 0; i < src.length; i++) {
    const head = /^  '([^']+)': \{$/.exec(src[i]);
    if (!head) continue;
    const seen = new Map();
    let j = i + 1;
    for (; j < src.length && src[j] !== '  },'; j++) {
      const prop = /^    (\w+): \[/.exec(src[j]);
      if (prop) seen.set(prop[1], (seen.get(prop[1]) || 0) + 1);
    }
    for (const [name, n] of seen) if (n > 1) repeats.push(`${head[1]} ${name} x${n} (line ${i + 1})`);
    i = j;
  }
  if (repeats.length) { console.log('REPEATED KEY ' + repeats.join('\nREPEATED KEY ')); process.exit(1); }
  console.log('keys ok: no route or property written twice in KNOWN_OVERLAPS');
  process.exit(0);
}

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, def) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : def);
const WIDTH = Number(arg('--width', 390));
const HEIGHT = Number(arg('--height', 844));
const FILTER = arg('--filter', null); // set 1899: a lobby filter chip to click first, e.g. --filter "Player-favored"
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
const ids = process.argv.includes('--ids')
  ? process.argv[process.argv.indexOf('--ids') + 1].split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim())).filter((s, i, a) => a.indexOf(s) === i)
  : [''].concat(execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').map((s) => s.trim()).filter(Boolean));

// Accepted overlaps at 390 by 844, by route and exact label pair. Each is a sticky bet dock (the board scrolls under it on purpose) and is
// printed as "known", not as a finding: keno and kenoboost (set 1570), mines and minesboost (set 1571), roulette and rouletteboost (set 1572).
// A pair not in this list is a finding, and so is a known pair that moves.
const KNOWN_OVERLAPS = {
  // set 1635: the Dial Window ring of 12 round 44 px sectors on a 250 px dial. Each sector is tested by its square box, and a sector
  // and the next one round the ring sit 32 by 33 px apart, so their boxes overlap by 12 by 12 px while the round buttons do not touch.
  // The ring cannot hold 44 px squares with no corner overlap on a 250 px dial (that needs a radius near 120 px). Same at both bars.
  '1024x1366': {
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  '1366x1024': {
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  // set 1639: the same Dial Window corner pairs on the phone bars 360 by 800 and 375 by 667 (measured with and without the
  // band zoom: the zoom scales both sides, so the count does not move). Not a new limit: the ring is the same 250 px dial.
  '360x800': {
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    // set 1655: the Roulette dock family at 360 by 800: the bet dock covers the lower number rows at rest (the board is scroll-reachable; the same family as 320 by 568).
    roulette: ['Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin'],
    rouletteboost: ['Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin'],
  },
  '375x667': {
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    // set 1655: the Roulette dock family at 375 by 667: the bet dock covers the lower number rows at rest (the board is scroll-reachable; the same family as 320 by 568).
    roulette: ['Bet on 0 | Chip ₿1.00', 'Bet on 0 | Chip ₿5.00', 'Bet on 0 | Chip ₿10.00', 'Bet on 0 | Chip ₿50.00', 'Bet on 0 | Undo', 'Bet on 0 | Clear', 'Bet on 3, red | Undo', 'Bet on 3, red | Clear', 'Bet on 3, red | Spin', 'Bet on 2, black | Undo', 'Bet on 2, black | Repeat last', 'Bet on 2, black | Spin', 'Bet on 1, red | Repeat last', 'Bet on 6, black | Spin', 'Bet on 5, red | Repeat last', 'Bet on 5, red | Spin', 'Bet on 4, black | Repeat last', 'Bet on 1–18 | Clear'],
    rouletteboost: ['Bet on 0 | Chip ₿1.00', 'Bet on 0 | Chip ₿5.00', 'Bet on 0 | Chip ₿10.00', 'Bet on 0 | Chip ₿50.00', 'Bet on 3, red | Undo', 'Bet on 3, red | Clear', 'Bet on 2, black | Undo', 'Bet on 6, black | Spin', 'Bet on 5, red | Repeat last', 'Bet on 5, red | Spin', 'Bet on 4, black | Repeat last', 'Bet on 9, red | Spin', 'Bet on 8, black | Repeat last', 'Bet on 8, black | Spin', 'Bet on 7, red | Repeat last', 'Bet on 1–18 | Clear'],
  },
  // set 1406: the sticky bet docks at 412 by 915 (set 1392, the same accepted families as 390 by 844 and 568 by 320)
  '768x1024': {
    // set 1657: the Dial Window corner pairs at 768 by 1024 (the same 250 px ring as every bar, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  '1280x800': {
    // set 1658: the Dial Window corner pairs at 1280 by 800 (the same 250 px ring as every bar, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  '844x390': {
    // set 1658: the Dial Window corner pairs at 844 by 390 (the same 250 px ring as every bar, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  '1024x768': {
    // set 1657: the Dial Window corner pairs (the same 250 px ring as every bar, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
  },
  '412x915': {
    // set 1656: the Dial Window corner pairs at 412 by 915 (the same 250 px ring as every phone bar, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    mines: ['3 mines | Add ₿1.00', '5 mines | Add ₿5.00', '5 mines | Add ₿10.00', '10 mines | Add ₿50.00'],
    minesboost: ['3 mines | Add ₿1.00', '5 mines | Add ₿5.00', '5 mines | Add ₿10.00', '10 mines | Add ₿50.00'],
    keno: ['73 | Halve bet', '74 | Halve bet', '74 | Double bet', '75 | Double bet', '76 | Play', '77 | Play', '80 | Halve bet'],
    kenoboost: ['73 | Halve bet', '74 | Halve bet', '74 | Double bet', '75 | Double bet', '76 | Play', '77 | Play', '80 | Halve bet'],
    roulette: ['Bet on 0 | Undo', 'Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin', 'Bet on 3, red | Spin', 'Bet on 2, black | Repeat last', 'Bet on 2, black | Spin', 'Bet on 1, red | Repeat last'],
    rouletteboost: ['Bet on 0 | Undo', 'Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin', 'Bet on 3, red | Spin', 'Bet on 2, black | Repeat last', 'Bet on 2, black | Spin', 'Bet on 1, red | Repeat last'],
  },
  // set 1405: the sticky bet docks at 667x375 (set 1578, the ui lane's accepted trade-off) and roulette's dock; Pack Rip's rack is not listed (Blocked, set 1379)
  '667x375': {
    mines: ['Cell 6 | Add ₿10.00', 'Cell 7 | Add ₿10.00', 'Cell 8 | Add ₿10.00', 'Cell 9 | Add ₿50.00', 'Cell 10 | Add ₿50.00', 'Cell 11 | Add ₿10.00', 'Cell 12 | Add ₿10.00', 'Cell 13 | Add ₿10.00', 'Cell 14 | Add ₿50.00', 'Cell 15 | Add ₿50.00', 'Cell 16 | Double bet', 'Cell 16 | Clear', 'Cell 17 | Clear', 'Cell 18 | Clear', 'Cell 19 | Clear', 'Cell 20 | Start', 'Cell 21 | Double bet', 'Cell 21 | Clear', 'Cell 22 | Clear', 'Cell 23 | Clear', 'Cell 24 | Clear', 'Cell 25 | Start'],
    minesboost: ['Cell 6 | Add ₿10.00', 'Cell 7 | Add ₿10.00', 'Cell 8 | Add ₿10.00', 'Cell 9 | Add ₿50.00', 'Cell 10 | Add ₿50.00', 'Cell 11 | Add ₿10.00', 'Cell 12 | Add ₿10.00', 'Cell 13 | Add ₿10.00', 'Cell 14 | Add ₿50.00', 'Cell 15 | Add ₿50.00', 'Cell 16 | Double bet', 'Cell 16 | Clear', 'Cell 17 | Clear', 'Cell 18 | Clear', 'Cell 19 | Clear', 'Cell 20 | Start', 'Cell 21 | Double bet', 'Cell 21 | Clear', 'Cell 22 | Clear', 'Cell 23 | Clear', 'Cell 24 | Clear', 'Cell 25 | Start'],
    keno: ['25 | Halve bet', '26 | Double bet', '27 | Play', '28 | Play', '29 | Play', '35 | Halve bet', '36 | Double bet', '37 | Play', '38 | Play', '39 | Play', 'Add ₿10.00 | Halve bet', 'Add ₿50.00 | Double bet'],
    kenoboost: ['25 | Halve bet', '26 | Double bet', '27 | Play', '28 | Play', '29 | Play', '35 | Halve bet', '36 | Double bet', '37 | Play', '38 | Play', '39 | Play', 'Add ₿10.00 | Halve bet', 'Add ₿50.00 | Double bet'],
    pickthree: ['Number 1 | Add ₿1.00', 'Number 2 | Add ₿1.00', 'Number 2 | Add ₿5.00', 'Number 2 | Halve bet', 'Number 2 | Double bet', 'Number 3 | Add ₿5.00', 'Number 3 | Add ₿10.00', 'Number 3 | Double bet', 'Number 3 | Clear', 'Number 4 | Add ₿10.00', 'Number 4 | Add ₿50.00', 'Number 4 | Clear', 'Number 5 | Add ₿50.00', 'Number 5 | Draw', 'Number 10 | Draw'],
    pickthreeboost: ['Number 1 | Add ₿1.00', 'Number 2 | Add ₿1.00', 'Number 2 | Add ₿5.00', 'Number 2 | Halve bet', 'Number 2 | Double bet', 'Number 3 | Add ₿5.00', 'Number 3 | Add ₿10.00', 'Number 3 | Double bet', 'Number 3 | Clear', 'Number 4 | Add ₿10.00', 'Number 4 | Add ₿50.00', 'Number 4 | Clear', 'Number 5 | Add ₿50.00', 'Number 5 | Draw', 'Number 10 | Draw'],
    sicbo: ['Big 11–17 | Add ₿1.00', 'Big 11–17 | Add ₿5.00', 'Big 11–17 | Halve bet', 'Big 11–17 | Double bet', '1 | Add ₿10.00', '1 | Add ₿50.00', '1 | Double bet', '1 | Clear', '1 | Roll', '2 | Roll', '4 | Halve bet', '4 | Double bet', '5 | Double bet', '5 | Clear', '5 | Roll', '6 | Roll'],
    sicboboost: ['Big 11–17 | Add ₿1.00', 'Big 11–17 | Add ₿5.00', 'Big 11–17 | Halve bet', 'Big 11–17 | Double bet', '1 | Add ₿10.00', '1 | Add ₿50.00', '1 | Double bet', '1 | Clear', '1 | Roll', '2 | Roll', '4 | Halve bet', '4 | Double bet', '5 | Double bet', '5 | Clear', '5 | Roll', '6 | Roll'],
    roulette: ['Bet on 33, black | Spin', 'Bet on 36, red | Spin', 'Bet on 33, black | Spin', 'Bet on 36, red | Spin', 'Bet on 15, black | Undo', 'Bet on 18, red | Undo', 'Bet on 18, red | Clear', 'Bet on 21, red | Clear', 'Bet on 24, black | Clear', 'Bet on 24, black | Repeat last', 'Bet on 27, red | Repeat last', 'Bet on 30, red | Repeat last'],
    // set 1658: the landscape-phone dock families at 667 by 375 (measured on the final tree). Roulette's bet rows and Keno's Add row sit under the
    // sticky dock (the same families as the 320 and 375 portrait keys); the Dial Window corners are the same ring as every bar.
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    rouletteboost: ['Bet on 15, black | Undo', 'Bet on 18, red | Undo', 'Bet on 18, red | Clear', 'Bet on 21, red | Clear', 'Bet on 24, black | Clear', 'Bet on 24, black | Repeat last', 'Bet on 27, red | Repeat last', 'Bet on 30, red | Repeat last', 'Bet on 33, black | Spin', 'Bet on 36, red | Spin', 'Bet on 33, black | Spin', 'Bet on 36, red | Spin'],
  },
  // set 1683: at 568 by 320 the Pack Rip set row (one row, 44 px chips, top of the stage) sits 5 px into the pack's Rip button box, under the centre chips; the chips are on top (z-index 4) and the button's visible area is the card.
  '568x320': {
    mines: ['Cell 1 | Add ₿10.00', 'Cell 2 | Add ₿10.00', 'Cell 3 | Add ₿10.00', 'Cell 4 | Add ₿50.00', 'Cell 5 | Add ₿50.00', 'Cell 6 | Double bet', 'Cell 6 | Clear', 'Cell 7 | Clear', 'Cell 8 | Clear', 'Cell 9 | Clear', 'Cell 10 | Start', 'Cell 11 | Double bet', 'Cell 11 | Clear', 'Cell 12 | Clear', 'Cell 13 | Clear', 'Cell 14 | Clear', 'Cell 15 | Start', 'Cell 16 | Double bet', 'Cell 16 | Clear', 'Cell 17 | Clear', 'Cell 18 | Clear', 'Cell 19 | Clear', 'Cell 20 | Start'],
    minesboost: ['Cell 1 | Add ₿10.00', 'Cell 2 | Add ₿10.00', 'Cell 3 | Add ₿10.00', 'Cell 4 | Add ₿50.00', 'Cell 5 | Add ₿50.00', 'Cell 6 | Double bet', 'Cell 6 | Clear', 'Cell 7 | Clear', 'Cell 8 | Clear', 'Cell 9 | Clear', 'Cell 10 | Start', 'Cell 11 | Double bet', 'Cell 11 | Clear', 'Cell 12 | Clear', 'Cell 13 | Clear', 'Cell 14 | Clear', 'Cell 15 | Start', 'Cell 16 | Double bet', 'Cell 16 | Clear', 'Cell 17 | Clear', 'Cell 18 | Clear', 'Cell 19 | Clear', 'Cell 20 | Start'],
    keno: ['15 | Halve bet', '16 | Double bet', '17 | Play', '18 | Play', '19 | Play', '25 | Halve bet', '26 | Double bet', '27 | Play', '28 | Play', '29 | Play'],
    kenoboost: ['15 | Halve bet', '16 | Double bet', '17 | Play', '18 | Play', '19 | Play', '25 | Halve bet', '26 | Double bet', '27 | Play', '28 | Play', '29 | Play'],
    pickthree: ['Number 2 | Halve bet', 'Number 2 | Double bet', 'Number 3 | Double bet', 'Number 3 | Clear', 'Number 4 | Clear', 'Number 5 | Draw', 'Number 10 | Draw'],
    pickthreeboost: ['Number 2 | Halve bet', 'Number 2 | Double bet', 'Number 3 | Double bet', 'Number 3 | Clear', 'Number 4 | Clear', 'Number 5 | Draw', 'Number 10 | Draw'],
    sicbo: ['Big 11–17 | Halve bet', 'Big 11–17 | Double bet', '1 | Double bet', '1 | Clear', '1 | Roll', '2 | Roll'],
    sicboboost: ['Big 11–17 | Halve bet', 'Big 11–17 | Double bet', '1 | Double bet', '1 | Clear', '1 | Roll', '2 | Roll'],
  },
  // keyed by width x height; the 390 by 844 pairs are the bet docks of set 1570 to 1572
  '390x844': {
    keno: ['51 | Halve bet', '52 | Halve bet', '52 | Double bet', '53 | Double bet', '53 | Play', '54 | Play'],
    kenoboost: ['51 | Halve bet', '52 | Halve bet', '52 | Double bet', '53 | Double bet', '53 | Play', '54 | Play'],
    mines: ['3 mines | Add ₿1.00', '5 mines | Add ₿5.00', '5 mines | Add ₿10.00', '10 mines | Add ₿50.00'],
    minesboost: ['3 mines | Add ₿1.00', '5 mines | Add ₿5.00', '5 mines | Add ₿10.00', '10 mines | Add ₿50.00'],
    roulette: ['Bet on 0 | Repeat last', 'Bet on 0 | Spin'],
    rouletteboost: ['Bet on 0 | Repeat last', 'Bet on 0 | Spin'],
  },
  // set 1582: at 561 by 844 the keno bet line (sticky from 561 px, UI-V32-1) covers the Add chips and Play at first view
  '561x844': {
    keno: ['Add ₿5.00 | Halve bet', 'Add ₿10.00 | Double bet', 'Add ₿10.00 | Play', 'Add ₿50.00 | Play'],
    kenoboost: ['Add ₿5.00 | Halve bet', 'Add ₿10.00 | Double bet', 'Add ₿10.00 | Play', 'Add ₿50.00 | Play'],
  },
  // set 1652: at 320 by 640 the Dial Window corner pairs (the same ring geometry as 320 by 568) and the Pack Rip label pair
  // (set 1644, the same label at 320 by 568). Roulette's dock family is listed below with its reason.
  '320x640': {
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    packrip: ['Rip open the Sprout Pack for ₿1.00 | Rip pack'],
    // set 1653: roulette's 0 row sits under the 198 px sticky dock at 320 by 640 (the board is 724 px; the 0 cell is reached by scrolling).
    // The same family as the 320 by 568 key. The Clear pair and the two 3 px slivers are the same dock edge, measured at 1.0 zoom
    // (0.8 and 0.7 gave 45 and 49 pairs, so no zoom is taken). Roulette's chip-row pairs are not listed: they are not reported at 640.
    roulette: ['Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin'],
    rouletteboost: ['Bet on 0 | Clear', 'Bet on 0 | Repeat last', 'Bet on 0 | Spin', 'Bet on 3, red | Spin', 'Bet on 1–18 | Spin'],
  },
  // set 1585: at 320 by 568 every dock covers the bottom rows of the board (set 1578); the arcade pair reads "This week (N)", so it is
  // matched by its label and the count is not part of it: see the note in docs/lanes/ui.md
  '320x568': {
    // set 1647: the Dial Window corner pairs at 320 by 568 (the ring geometry, not a new limit).
    dialwindow: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    dialwindowboost: ['Sector 2 | Sector 3', 'Sector 5 | Sector 6', 'Sector 8 | Sector 9', 'Sector 11 | Sector 12'],
    packrip: ['Rip open the Sprout Pack for ₿1.00 | Rip pack', 'Rip open the Sprout Pack for ₿1.00 | Binder 0/81'],
    mines: ['Cell 11 | Add ₿1.00', 'Cell 12 | Add ₿1.00', 'Cell 12 | Add ₿5.00', 'Cell 13 | Add ₿5.00', 'Cell 13 | Add ₿10.00', 'Cell 14 | Add ₿10.00', 'Cell 14 | Add ₿50.00', 'Cell 15 | Add ₿50.00', 'Cell 16 | Add ₿1.00', 'Cell 17 | Add ₿1.00', 'Cell 17 | Add ₿5.00', 'Cell 17 | Halve bet', 'Cell 18 | Add ₿5.00', 'Cell 18 | Add ₿10.00', 'Cell 18 | Halve bet', 'Cell 18 | Double bet', 'Cell 19 | Add ₿10.00', 'Cell 19 | Add ₿50.00', 'Cell 19 | Double bet', 'Cell 19 | Clear', 'Cell 20 | Add ₿50.00', 'Cell 20 | Clear', 'Cell 21 | Start', 'Cell 22 | Halve bet', 'Cell 22 | Start', 'Cell 23 | Halve bet', 'Cell 23 | Double bet', 'Cell 23 | Start', 'Cell 24 | Double bet', 'Cell 24 | Clear', 'Cell 24 | Start', 'Cell 25 | Clear', 'Cell 25 | Start'],
    minesboost: ['Cell 11 | Add ₿1.00', 'Cell 12 | Add ₿1.00', 'Cell 12 | Add ₿5.00', 'Cell 13 | Add ₿5.00', 'Cell 13 | Add ₿10.00', 'Cell 14 | Add ₿10.00', 'Cell 14 | Add ₿50.00', 'Cell 15 | Add ₿50.00', 'Cell 16 | Add ₿1.00', 'Cell 17 | Add ₿1.00', 'Cell 17 | Add ₿5.00', 'Cell 17 | Halve bet', 'Cell 18 | Add ₿5.00', 'Cell 18 | Add ₿10.00', 'Cell 18 | Halve bet', 'Cell 18 | Double bet', 'Cell 19 | Add ₿10.00', 'Cell 19 | Add ₿50.00', 'Cell 19 | Double bet', 'Cell 19 | Clear', 'Cell 20 | Add ₿50.00', 'Cell 20 | Clear', 'Cell 21 | Start', 'Cell 22 | Halve bet', 'Cell 22 | Start', 'Cell 23 | Halve bet', 'Cell 23 | Double bet', 'Cell 23 | Start', 'Cell 24 | Double bet', 'Cell 24 | Clear', 'Cell 24 | Start', 'Cell 25 | Clear', 'Cell 25 | Start'],
    pickthree: ['Number 1 | Add ₿1.00', 'Number 2 | Add ₿5.00', 'Number 3 | Add ₿10.00', 'Number 4 | Add ₿50.00', 'Number 5 | Add ₿1.00', 'Number 6 | Add ₿5.00', 'Number 6 | Halve bet', 'Number 7 | Add ₿10.00', 'Number 7 | Double bet', 'Number 7 | Clear', 'Number 8 | Add ₿50.00', 'Number 8 | Clear', 'Number 9 | Halve bet', 'Number 9 | Draw', 'Number 10 | Double bet', 'Number 10 | Clear', 'Number 10 | Draw'],
    pickthreeboost: ['Number 1 | Add ₿1.00', 'Number 2 | Add ₿5.00', 'Number 3 | Add ₿10.00', 'Number 4 | Add ₿50.00', 'Number 5 | Add ₿1.00', 'Number 6 | Add ₿5.00', 'Number 6 | Halve bet', 'Number 7 | Add ₿10.00', 'Number 7 | Double bet', 'Number 7 | Clear', 'Number 8 | Add ₿50.00', 'Number 8 | Clear', 'Number 9 | Halve bet', 'Number 9 | Draw', 'Number 10 | Double bet', 'Number 10 | Clear', 'Number 10 | Draw'],
    sicbo: ['Small 4–10 | Add ₿1.00', 'Small 4–10 | Add ₿5.00', 'Big 11–17 | Add ₿5.00', 'Big 11–17 | Add ₿10.00', '1 | Add ₿10.00', '1 | Add ₿50.00', '2 | Add ₿50.00', '4 | Halve bet', '4 | Double bet', '4 | Roll', '5 | Double bet', '5 | Clear', '6 | Clear'],
    sicboboost: ['Small 4–10 | Add ₿1.00', 'Small 4–10 | Add ₿5.00', 'Big 11–17 | Add ₿5.00', 'Big 11–17 | Add ₿10.00', '1 | Add ₿10.00', '1 | Add ₿50.00', '2 | Add ₿50.00', '4 | Halve bet', '4 | Double bet', '4 | Roll', '5 | Double bet', '5 | Clear', '6 | Clear'],
    arcade: ['Plays | This week (0)'],
  },
};
// Runs in the page: the visible controls with their boxes, then every overlapping pair that is not nested.
const MEASURE = () => {
  const sel = 'button, a[href], input, select, textarea, [role="button"]';
  // An open modal, a Bw splash, or an arcade intro card (.mg-overlay, inset over its stage) covers the page: the controls behind it cannot be tapped, so only the topmost overlay's controls are measured.
  const overlays = [...document.querySelectorAll('.modal-backdrop, .bw, dialog[open], .mg-overlay:not([hidden])')].filter((o) => getComputedStyle(o).display !== 'none');
  const top = overlays.length ? overlays[overlays.length - 1] : null;
  let covered = 0;
  const els = [...document.querySelectorAll(sel)].filter((e) => {
    if (top && !top.contains(e)) { covered++; return false; }
    if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return false;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  });
  const label = (e) => ((e.getAttribute('aria-label') || e.textContent || e.id || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40));
  // set 1607: the parent's class is printed with a pair in --json, so a pair can be traced to its element
  const where = (e) => (e.closest('[class]') && e.parentElement ? (e.parentElement.tagName + '.' + String(e.parentElement.className).split(' ')[0]) : e.tagName);
  const pairs = [], parentsOut = [];
  for (let i = 0; i < els.length; i++) {
    for (let j = i + 1; j < els.length; j++) {
      const a = els[i], b = els[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 2 && oy > 2) { pairs.push(`${label(a)} | ${label(b)} (${Math.round(ox)} by ${Math.round(oy)} px)`); parentsOut.push([where(a), where(b)]); }
    }
  }
  return { controls: els.length, pairs, covered, parents: parentsOut };
};

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  let overlaps = 0, controls = 0, covered = 0, knownCount = 0;
  const rows = [];
  if (process.argv.includes('--seed-recent')) {
    await pg.goto(`http://localhost:${port}/#/`, { waitUntil: 'load' });
    await pg.evaluate((k) => localStorage.setItem('freeplay.recent', JSON.stringify(k)), ['packrip', 'keno', 'dice', 'slots']);
    await pg.reload({ waitUntil: 'load' });
  }
  for (const id of ids) {
    await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    // Set 1899: --filter NAME clicks the lobby filter chip whose label starts with NAME before measuring (the lobby only)
    if (FILTER && id === 'lobby') {
      await pg.evaluate((name) => { const f = [...document.querySelectorAll('button.filter')].find((b) => b.textContent.trim().startsWith(name)); if (f) f.click(); }, FILTER);
      await pg.waitForTimeout(400);
    }
    const res = await pg.evaluate(MEASURE);
    controls += res.controls;
    covered += res.covered;
    for (const [pi, p] of res.pairs.entries()) {
      const label = p.replace(/ \(\d+ by \d+ px\)$/, '');
      // set 1590: a count in parentheses ("This week (4)") is matched as "(N)", so a week's new count does not turn a known pair into a finding
      rows.push({ route: id || 'lobby', pair: label, known: false, parents: res.parents[pi] });
      if ((KNOWN_OVERLAPS[`${WIDTH}x${HEIGHT}`]?.[id] || []).some((k) => k.replace(/\(\d+\)/g, '(N)') === label.replace(/\(\d+\)/g, '(N)'))) { knownCount++; rows[rows.length - 1].known = true; console.log(`known    ${(id || 'lobby').padEnd(20)} ${p}`); continue; }
      overlaps++; console.log(`OVERLAP ${(id || 'lobby').padEnd(20)} ${p}`);
    }
  }
  await b.close();
  srv.close();
  const jsonAt = process.argv.indexOf('--json');
  if (jsonAt > -1) fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify(rows, null, 1) + '\n');
  console.log(`overlap-check: ${ids.length} routes at ${WIDTH} by ${HEIGHT} px; controls measured ${controls}; behind an open modal, skipped ${covered}; known ${knownCount}; overlapping pairs ${overlaps}`);
  process.exit(overlaps ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
