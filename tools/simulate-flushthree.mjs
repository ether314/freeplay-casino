// Exact check of Flush Three: enumerates all C(52,3) = 22,100 three-card hands from a fresh deck.
// The suit rule and payout come from js/games/flushthree-math.js, the same code the game runs.
import { allSameSuit, returnFor, PAY, BOOST_PAY } from '../js/games/flushthree-math.js';

let hands = 0;
let wins = 0;
let back = 0;
let boostBack = 0;
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      hands++;
      const won = allSameSuit(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
    }
console.log(`hands: ${hands.toLocaleString('en-US')}; all one suit: ${wins.toLocaleString('en-US')}`);
console.log(`Flush Three return: ${((back / 100 / hands) * 100).toFixed(4)}%  (win pays ${PAY}:1)`);
console.log(`Flush Three Boost return: ${((boostBack / 100 / hands) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 1144/22100 × 19.70)`);
