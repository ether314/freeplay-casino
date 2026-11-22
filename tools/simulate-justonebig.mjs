// Exact check of Just One Big: enumerates all 36 rolls of two dice.
// The rule and payout come from js/games/justonebig-math.js, the same code the game runs.
import { justOneBig, returnFor, PAY } from '../js/games/justonebig-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = justOneBig(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
  }
console.log(`rolls: ${rolls}; exactly one 5 or 6: ${wins}`);
console.log(`Just One Big return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/36 × ${(1 + PAY).toFixed(2)})`);
