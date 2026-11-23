// Exact check of Pick a Color: for each of the two colors you could choose, enumerates every ordered pair of distinct
// cards from a 52-card deck (2,652 pairs), so 5,304 cases. The rule and pays come from js/games/pickcolor-math.js.
// Run: node tools/simulate-pickcolor.mjs
import { bothColor, returnFor, PAY, BOOST_PAY } from '../js/games/pickcolor-math.js';

const STAKE = 100;
let cases = 0;
let hits = 0;
let base = 0;
let boost = 0;
for (let color = 0; color < 2; color++) {
  for (let a = 0; a < 52; a++) {
    for (let b = 0; b < 52; b++) {
      if (a === b) continue;
      cases++;
      const won = bothColor(color, a, b);
      if (won) hits++;
      base += returnFor(STAKE, won, PAY);
      boost += returnFor(STAKE, won, BOOST_PAY);
    }
  }
}
const pct = (total) => (total / (cases * STAKE)) * 100;
console.log(`cases: ${cases} (2 colors × 2,652 ordered pairs); both cards your color: ${hits}`);
console.log(`Pick a Color return: ${pct(base).toFixed(4)}%  (exact: 650/2652 × 3.92)`);
console.log(`Pick a Color Boost return: ${pct(boost).toFixed(4)}%  (exact: 650/2652 × 4.16)`);
