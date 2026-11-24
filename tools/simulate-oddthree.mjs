// Exact check of Odd Three: enumerates all C(52,3) = 22,100 three-card hands from a fresh deck.
// The parity rule and payout come from js/games/oddthree-math.js, the same code the game runs.
import { isOdd, returnFor, PAY, BOOST_PAY } from '../js/games/oddthree-math.js';

let hands = 0;
let odd = 0;
let back = 0;
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      hands++;
      const won = isOdd(a, b, c);
      if (won) odd++;
      back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
    }
console.log(`hands: ${hands.toLocaleString('en-US')}; odd totals: ${odd.toLocaleString('en-US')} (${((odd / hands) * 100).toFixed(4)}%)`);
console.log(`Odd Three return: ${((back / 100 / hands) * 100).toFixed(4)}%  (win pays ${PAY}:1)`);
console.log(`Odd Three Boost return: ${((boostBack / 100 / hands) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 66024/132600 × 2.05)`);
