// Exact check of Three Faces: every choice of three faces (20) against every roll (6 faces).
// The rule and payout come from js/games/threefaces-math.js, the same code the game uses.
import { inThree, returnFor, PAY, BOOST_PAY } from '../js/games/threefaces-math.js';

let combos = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = a + 1; b <= 6; b++)
    for (let c = b + 1; c <= 6; c++)
      for (let roll = 1; roll <= 6; roll++) {
        combos++;
        back += returnFor(100, inThree([a, b, c], roll)); // stake of 100 units
        backBoost += returnFor(100, inThree([a, b, c], roll), BOOST_PAY);
      }
console.log(`choices × rolls: ${combos}`);
console.log(`Three Faces return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 3/6 × ${(1 + PAY).toFixed(2)})`);
console.log(`Three Faces Boost return: ${((backBoost / 100 / combos) * 100).toFixed(4)}%`);
