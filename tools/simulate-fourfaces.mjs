// Exact check of Four Faces: every choice of four faces (15) against every roll (6 faces).
// The rule and payout come from js/games/fourfaces-math.js, the same code the game uses.
import { inFour, returnFor, PAY, BOOST_PAY } from '../js/games/fourfaces-math.js';

let combos = 0;
let back = 0;
let backBoost = 0;
for (let skip1 = 1; skip1 <= 6; skip1++)
  for (let skip2 = skip1 + 1; skip2 <= 6; skip2++) {
    const picks = [1, 2, 3, 4, 5, 6].filter((f) => f !== skip1 && f !== skip2);
    for (let roll = 1; roll <= 6; roll++) {
      combos++;
      back += returnFor(100, inFour(picks, roll)); // stake of 100 units
      backBoost += returnFor(100, inFour(picks, roll), BOOST_PAY);
    }
  }
console.log(`choices × rolls: ${combos}`);
console.log(`Four Faces return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 4/6 × ${(1 + PAY).toFixed(2)})`);
console.log(`Four Faces Boost return: ${((backBoost / 100 / combos) * 100).toFixed(4)}%`);
