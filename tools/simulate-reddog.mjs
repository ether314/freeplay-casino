// Exact check of Red Dog: enumerates every ordered pair of distinct first cards (2,652). A pair or two neighbours push and
// need no third card. Every other pair is averaged over the 50 cards that can come third. The rule and pays come from
// js/games/reddog-math.js. Run: node tools/simulate-reddog.mjs
import { pushes, returnFor, PAY, BOOST_PAY } from '../js/games/reddog-math.js';

const STAKE = 100;
let pairs = 0;
let pushed = 0;
let base = 0;
let boost = 0;
for (let a = 0; a < 52; a++) {
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    pairs++;
    if (pushes(a, b)) {
      pushed++;
      base += STAKE;
      boost += STAKE;
      continue;
    }
    let baseSum = 0;
    let boostSum = 0;
    let thirds = 0;
    for (let c = 0; c < 52; c++) {
      if (c === a || c === b) continue;
      thirds++;
      baseSum += returnFor(STAKE, a, b, c, PAY);
      boostSum += returnFor(STAKE, a, b, c, BOOST_PAY);
    }
    base += baseSum / thirds;
    boost += boostSum / thirds;
  }
}
const pct = (total) => (total / (pairs * STAKE)) * 100;
console.log(`first two cards: ${pairs} ordered pairs, ${pushed} push (a pair or neighbours in rank)`);
console.log(`Red Dog return: ${pct(base).toFixed(4)}%  (exact: over every deal, 52 × 51 × 50)`);
console.log(`Red Dog Boost return: ${pct(boost).toFixed(4)}%  (exact: over every deal, 52 × 51 × 50)`);
