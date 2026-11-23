// Exact check of Five Faces: every choice of five faces (6, one left out each) against every roll (6 faces).
// The rule and payout come from js/games/fivefaces-math.js, the same code the game uses.
import { inFive, returnFor, PAY, BOOST_PAY } from '../js/games/fivefaces-math.js';

let combos = 0;
let back = 0;
let backBoost = 0;
for (let skip = 1; skip <= 6; skip++) {
  const picks = [1, 2, 3, 4, 5, 6].filter((f) => f !== skip);
  for (let roll = 1; roll <= 6; roll++) {
    combos++;
    back += returnFor(100, inFive(picks, roll)); // stake of 100 units
    backBoost += returnFor(100, inFive(picks, roll), BOOST_PAY);
  }
}
console.log(`choices × rolls: ${combos}`);
console.log(`Five Faces return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 5/6 × ${(1 + PAY).toFixed(2)})`);
console.log(`Five Faces Boost return: ${((backBoost / 100 / combos) * 100).toFixed(4)}%`);
