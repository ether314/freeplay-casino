// Exact check of All Different: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/alldiff-math.js, the same code the game runs.
import { allDifferent, returnFor, PAY } from '../js/games/alldiff-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = allDifferent(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
    }
console.log(`rolls: ${rolls}; all different ${wins}`);
console.log(`All Different return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: 120/216 × ${(1 + PAY).toFixed(2)})`);
