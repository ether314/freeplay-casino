// Exact check of First Tail: enumerates all 64 ways six fair coins can fall (tails = true), and for each pick of flip 1 to 6
// adds up the returns. The rule and pays come from js/games/firsttail-math.js. Run: node tools/simulate-firsttail.mjs
import { FLIPS, PAY, BOOST_PAY, firstTailOf, returnFor } from '../js/games/firsttail-math.js';

const STAKE = 100;
const outcomes = 1 << FLIPS;
let sumBase = 0;
let sumBoost = 0;
for (let pick = 1; pick <= FLIPS; pick++) {
  let base = 0;
  let boost = 0;
  for (let bits = 0; bits < outcomes; bits++) {
    const flips = Array.from({ length: FLIPS }, (_, i) => ((bits >> i) & 1) === 1);
    const won = firstTailOf(flips) === pick;
    base += returnFor(STAKE, won, PAY[pick]);
    boost += returnFor(STAKE, won, BOOST_PAY[pick]);
  }
  const pct = (total) => (total / (outcomes * STAKE)) * 100;
  sumBase += pct(base);
  sumBoost += pct(boost);
  console.log(`first tail on flip ${pick}: base ${pct(base).toFixed(4)}%, boost ${pct(boost).toFixed(4)}%`);
}
console.log(`First Tail return (average over the six picks): ${(sumBase / FLIPS).toFixed(4)}%  (exact: 1/2^n × (1 + pay) = 0.96 for each n)`);
console.log(`First Tail Boost return (average over the six picks): ${(sumBoost / FLIPS).toFixed(4)}%  (exact: 1/2^n × (1 + pay) = 1.02 for each n)`);
