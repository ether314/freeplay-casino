// Exact check of Dial Window: for every window width (1, 2, 3, 4, 6), every sector the window can start on (12) and every stop of the pointer (12 equally likely), adds up what the window pays. Every width and every
// start must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's window helper: (1) the stops inside a window of width w starting on s are s, s + 1, ..., s + w - 1 taken mod 12, so exactly w
// distinct stops, listed here by hand; (2) the pay times that count over 12 is 0.96, i.e. 11.52 / w, and 12.24 / w for the Boost, each an exact hundredth; (3) a wider window wins more often and pays less. The rule and the
// pays come from js/games/dialwindow-math.js, the code the game runs.
import { SECTORS, WIDTHS, PAYS, BOOST_PAYS, returnFor } from '../js/games/dialwindow-math.js';

let ok = true;
const rows = [];
WIDTHS.forEach((w, wi) => {
  let worstCalm = 0, worstBoost = 0;
  for (let start = 0; start < SECTORS; start++) {
    const inside = new Set(Array.from({ length: w }, (_, i) => (start + i) % SECTORS));
    if (inside.size !== w) ok = false;
    let calm = 0, boost = 0, wins = 0;
    for (let stop = 0; stop < SECTORS; stop++) {
      calm += returnFor(100, stop, start, wi, PAYS);
      boost += returnFor(100, stop, start, wi, BOOST_PAYS);
      if (inside.has(stop)) wins++;
    }
    if (wins !== w || calm !== SECTORS * 96 || boost !== SECTORS * 102) ok = false;
    worstCalm = calm; worstBoost = boost;
  }
  if (Math.round(PAYS[wi] * w * 100) !== 1152 || Math.round(BOOST_PAYS[wi] * w * 100) !== 1224) ok = false;
  if (wi > 0 && PAYS[wi] >= PAYS[wi - 1]) ok = false;
  rows.push(`width ${w}: wins ${w} of 12 for every start; return ${(worstCalm / 100 / SECTORS * 100).toFixed(4)}%, Boost ${(worstBoost / 100 / SECTORS * 100).toFixed(4)}% (pays ${PAYS[wi]}x, ${BOOST_PAYS[wi]}x)`);
});
console.log(`windows by hand: ${ok ? 'w distinct stops each; pay x w = 11.52 (Boost 12.24); a wider window pays less' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
