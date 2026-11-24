// Exact check of Face Cards: enumerates all C(52,3) = 22,100 three-card hands from a fresh deck.
// The face rule and payout come from js/games/faces-math.js, the same code the game runs.
import { faceCount, returnFor, PAY, BOOST_PAY } from '../js/games/faces-math.js';

let hands = 0;
let back = 0;
let boostBack = 0;
const counts = {};
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      const k = faceCount([a, b, c]);
      counts[k] = (counts[k] || 0) + 1;
      back += returnFor(100, k); // stake of 100 units
      boostBack += returnFor(100, k, BOOST_PAY);
      hands++;
    }
console.log(`hands: ${hands.toLocaleString('en-US')}; face counts ${JSON.stringify(counts)}`);
console.log(`Face Cards return: ${((back / 100 / hands) * 100).toFixed(4)}%  (pays ${JSON.stringify(PAY)})`);
console.log(`Face Cards Boost return: ${((boostBack / 100 / hands) * 100).toFixed(4)}%  (closest two-decimal pays to 102%: (2640 × 7.43 + 220 × 13.3) / 22100)`);
