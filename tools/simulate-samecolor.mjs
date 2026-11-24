// Exact check of Same Colour Pair: enumerates every ordered pair of different cards from a 52-card deck (52 × 51).
// The colour rule and payout come from js/games/samecolor-math.js, the same code the game runs.
import { sameColour, returnFor, PAY, BOOST_PAY } from '../js/games/samecolor-math.js';

let pairs = 0;
let wins = 0;
let back = 0;
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    pairs++;
    const won = sameColour(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
  }
console.log(`ordered pairs: ${pairs} (same colour ${wins}, ${((wins / pairs) * 100).toFixed(4)}%)`);
console.log(`Same Colour Pair return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1300/2652 × ${(1 + PAY).toFixed(2)})`);
console.log(`Same Colour Pair Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 1300/2652 × 2.08)`);
