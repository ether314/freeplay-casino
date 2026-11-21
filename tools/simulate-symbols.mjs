// Exact check of Six Symbols: enumerates all 216 rolls of three six-sided faces for every symbol you could bet on.
// The payout comes from js/games/symbols-math.js, the same code the game runs.
import { SYMBOLS, matches, returnFor, BOOST_PER_MATCH } from '../js/games/symbols-math.js';

const rolls = [];
for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) rolls.push([a, b, c]);
let worst = Infinity;
let best = -Infinity;
for (let bet = 0; bet < SYMBOLS.length; bet++) {
  let back = 0;
  for (const faces of rolls) back += returnFor(100, matches(bet, faces)); // stake of 100 units
  const pct = (back / 100 / rolls.length) * 100;
  worst = Math.min(worst, pct);
  best = Math.max(best, pct);
}
console.log(`rolls: ${rolls.length} per bet, ${SYMBOLS.length} symbols`);
console.log(`Six Symbols return: ${worst.toFixed(4)}% (lowest) to ${best.toFixed(4)}% (highest); each symbol is the same`);
console.log(`exact: 0.5 × 1.08 + 91/216 = ${((0.5 * 1.08 + 91 / 216) * 100).toFixed(4)}%`);

let boost = 0;
for (const faces of rolls) boost += returnFor(100, matches(0, faces), BOOST_PER_MATCH);
console.log(`Six Symbols Boost return: ${((boost / 100 / rolls.length) * 100).toFixed(4)}%`);
