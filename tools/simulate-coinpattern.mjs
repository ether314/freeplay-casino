// Exact check of Coin Pattern: enumerates all eight ways three coins can fall, and for each pattern you could pick adds up the
// returns. The rule and pays come from js/games/coinpattern-math.js. Run: node tools/simulate-coinpattern.mjs
import { COINS, PAY, BOOST_PAY, patternOf, patternName, returnFor } from '../js/games/coinpattern-math.js';

const STAKE = 100;
const outcomes = 1 << COINS;
let sumBase = 0;
let sumBoost = 0;
for (let pick = 0; pick < outcomes; pick++) {
  let base = 0;
  let boost = 0;
  for (let bits = 0; bits < outcomes; bits++) {
    const flips = Array.from({ length: COINS }, (_, i) => ((bits >> (COINS - 1 - i)) & 1) === 1);
    const won = patternOf(flips) === pick;
    base += returnFor(STAKE, won, PAY);
    boost += returnFor(STAKE, won, BOOST_PAY);
  }
  const pct = (total) => (total / (outcomes * STAKE)) * 100;
  sumBase += pct(base);
  sumBoost += pct(boost);
  if (pick === 0 || pick === outcomes - 1) console.log(`pattern ${patternName(pick)}: base ${pct(base).toFixed(4)}%, boost ${pct(boost).toFixed(4)}%`);
}
console.log(`Coin Pattern return (every pattern is the same): ${(sumBase / outcomes).toFixed(4)}%  (exact: 1/8 × (1 + 6.68) = 0.96)`);
console.log(`Coin Pattern Boost return: ${(sumBoost / outcomes).toFixed(4)}%  (exact: 1/8 × (1 + 7.16) = 1.02)`);
