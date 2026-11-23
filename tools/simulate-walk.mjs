// Exact check of Random Walk: enumerates all eight ways three fair steps can fall (each +1 or -1), and for each end position
// you could pick adds up the returns. The rule and pays come from js/games/walk-math.js. Run: node tools/simulate-walk.mjs
import { STEPS, PICKS, PAY, BOOST_PAY, endOf, returnFor } from '../js/games/walk-math.js';

const STAKE = 100;
const outcomes = 1 << STEPS;
let sumBase = 0;
let sumBoost = 0;
for (const pick of PICKS) {
  let base = 0;
  let boost = 0;
  for (let bits = 0; bits < outcomes; bits++) {
    const steps = Array.from({ length: STEPS }, (_, i) => ((bits >> i) & 1) === 1);
    const won = endOf(steps) === pick;
    base += returnFor(STAKE, won, PAY, pick);
    boost += returnFor(STAKE, won, BOOST_PAY, pick);
  }
  const pct = (total) => (total / (outcomes * STAKE)) * 100;
  sumBase += pct(base);
  sumBoost += pct(boost);
  console.log(`end at ${pick > 0 ? '+' : ''}${pick}: base ${pct(base).toFixed(4)}%, boost ${pct(boost).toFixed(4)}%`);
}
console.log(`Random Walk return (average over the four picks): ${(sumBase / PICKS.length).toFixed(4)}%  (exact: 3/8 × 2.56 = 1/8 × 7.68 = 0.96)`);
console.log(`Random Walk Boost return (average over the four picks): ${(sumBoost / PICKS.length).toFixed(4)}%  (exact: 3/8 × 2.72 = 1/8 × 8.16 = 1.02)`);
