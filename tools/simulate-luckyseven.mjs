// Exact check of Lucky Seven Cards: enumerates every ordered pair of different cards from a 52-card deck (52 × 51 = 2,652).
// The value rule and payout come from js/games/luckyseven-math.js, the same code the game runs.
import { isSeven, returnFor, PAY, BOOST_PAY } from '../js/games/luckyseven-math.js';

let pairs = 0;
let wins = 0;
let back = 0;
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    pairs++;
    const won = isSeven(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
  }
console.log(`ordered pairs: ${pairs}; totals of 7: ${wins}`);
console.log(`Lucky Seven Cards return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (win pays ${PAY}:1)`);
console.log(`Lucky Seven Cards Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 96/2652 × 28.18)`);
