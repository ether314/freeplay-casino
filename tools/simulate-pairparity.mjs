// Exact check of Pair Parity: enumerates every ordered pair of different cards from a 52-card deck (52 × 51 = 2,652).
// The parity rule and payout come from js/games/pairparity-math.js, the same code the game runs.
import { sameParity, returnFor, PAY, BOOST_PAY } from '../js/games/pairparity-math.js';

let pairs = 0;
let wins = 0;
let back = 0;
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    pairs++;
    const won = sameParity(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
  }
console.log(`ordered pairs: ${pairs}; same parity: ${wins} (${((wins / pairs) * 100).toFixed(4)}%)`);
console.log(`Pair Parity return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (win pays ${PAY}:1)`);
console.log(`Pair Parity Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 1308/2652 × 2.07)`);
