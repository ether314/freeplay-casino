// Exact check of 21 Plus Three: enumerates every ordered deal of three distinct cards (two yours, one the dealer's up card):
// 132,600 deals, all equally likely. The hand ranking and pays come from js/games/plus3-math.js. Run: node tools/simulate-plus3.mjs
import { categoryOf, returnFor, PAY, BOOST_PAY } from '../js/games/plus3-math.js';

const STAKE = 100;
let deals = 0;
let base = 0;
let boost = 0;
const counts = {};
for (let a = 0; a < 52; a++) {
  for (let b = 0; b < 52; b++) {
    for (let c = 0; c < 52; c++) {
      if (a === b || b === c || a === c) continue;
      deals++;
      const cat = categoryOf(a, b, c);
      counts[cat] = (counts[cat] || 0) + 1;
      base += returnFor(STAKE, a, b, c, PAY);
      boost += returnFor(STAKE, a, b, c, BOOST_PAY);
    }
  }
}
const pct = (total) => (total / (deals * STAKE)) * 100;
for (const [cat, n] of Object.entries(counts)) console.log(`${cat}: ${n} of ${deals} (${((n / deals) * 100).toFixed(4)}%)`);
console.log(`deals: ${deals}`);
console.log(`21 Plus Three return: ${pct(base).toFixed(4)}%  (exact: over every deal, 132,600)`);
console.log(`21 Plus Three Boost return: ${pct(boost).toFixed(4)}%  (exact: over every deal, 132,600)`);
