// Exact check of Two Faces: every pair of distinct picks (15 pairs) against every roll (6 faces).
// The rule and payout come from js/games/twofaces-math.js, the same code the game uses.
import { inPicks, returnFor, PAY } from '../js/games/twofaces-math.js';

let combos = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = a + 1; b <= 6; b++)
    for (let roll = 1; roll <= 6; roll++) {
      combos++;
      back += returnFor(100, inPicks([a, b], roll)); // stake of 100 units
    }
console.log(`pick pairs × rolls: ${combos}`);
console.log(`Two Faces return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 2/6 × ${(1 + PAY).toFixed(2)})`);
