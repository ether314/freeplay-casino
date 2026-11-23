// Exact check of Three of a Color: enumerates every ordered deal of three distinct cards: 132,600 deals, all equally likely.
// The rule and pays come from js/games/threecolor-math.js. Run: node tools/simulate-threecolor.mjs
import { allSameColor, returnFor, PAY, BOOST_PAY } from '../js/games/threecolor-math.js';

const STAKE = 100;
let deals = 0;
let won = 0;
let base = 0;
let boost = 0;
for (let a = 0; a < 52; a++) {
  for (let b = 0; b < 52; b++) {
    for (let c = 0; c < 52; c++) {
      if (a === b || b === c || a === c) continue;
      deals++;
      if (allSameColor(a, b, c)) won++;
      base += returnFor(STAKE, a, b, c, PAY);
      boost += returnFor(STAKE, a, b, c, BOOST_PAY);
    }
  }
}
const pct = (total) => (total / (deals * STAKE)) * 100;
console.log(`deals: ${deals}, all one color: ${won} (${((won / deals) * 100).toFixed(4)}%)`);
console.log(`Three of a Color return: ${pct(base).toFixed(4)}%  (exact: 31,200 / 132,600 × 4.08)`);
console.log(`Three of a Color Boost return: ${pct(boost).toFixed(4)}%  (exact: 31,200 / 132,600 × 4.34)`);
