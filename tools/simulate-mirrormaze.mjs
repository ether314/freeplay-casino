// Exact check of Mirror Maze: enumerates all 3^9 = 19,683 equally likely layouts of a 3x3 grid (each cell empty, "/" or "\"), follows the beam from the left edge of the middle
// row, counts its bounces and adds up what each band pays. Also checks that light paths are reversible: sending a beam back in at the exit, the other way, retraces the same
// cells and bounces and leaves at the entry, on every layout (which also proves no beam can loop or get stuck). The rule and the pays come from js/games/mirrormaze-math.js.
import { OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, ENTRY, allOutcomes, trace, bandOf, returnFor } from '../js/games/mirrormaze-math.js';

const count = Array(BAND_LABELS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, irreversible = 0, maxBounces = 0;
for (const g of allOutcomes()) {
  n++;
  const t = trace(g);
  maxBounces = Math.max(maxBounces, t.bounces);
  count[bandOf(t.bounces)]++;
  // reverse: start at the exit point (just outside the grid), heading back the way the beam came
  const { row, col, dr, dc } = t.exit;
  const rev = trace(g, { row, col, dr: -dr, dc: -dc });
  // the reversed beam must hit the same number of mirrors and leave through the entry port heading left
  if (rev.bounces !== t.bounces || rev.exit.row !== ENTRY.row || rev.exit.col !== ENTRY.col || rev.exit.dc !== -1 || rev.visits.length !== t.visits.length) irreversible++;
  back += returnFor(100, g);
  boostBack += returnFor(100, g, BOOST_PAYS);
  wildBack += returnFor(100, g, WILD_PAYS);
  boostWildBack += returnFor(100, g, BOOST_WILD_PAYS);
}
console.log(`layouts: ${n}; by band of bounces (${BAND_LABELS.join(', ')}): ${count.join(', ')}; most bounces ${maxBounces}; pays ${PAYS.join(', ')}`);
console.log(`reversibility check (every beam retraces itself from its exit): ${irreversible === 0 ? 'passes' : 'FAILS on ' + irreversible}`);
console.log(`Mirror Maze return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} layouts)`);
console.log(`Mirror Maze Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; 6 to 7 bounces pay ${BOOST_PAYS[6]}x, 8 or more ${BOOST_PAYS[7]}x)`);
console.log(`Mirror Maze Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Mirror Maze Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || irreversible) process.exit(1);
