// Exact check of Neighbour Dice: enumerates all 36 rolls of two dice.
// The rule and payout come from js/games/neighbour-math.js, the same code the game runs.
import { isNeighbour, returnFor, PAY } from '../js/games/neighbour-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = isNeighbour(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
  }
console.log(`rolls: ${rolls}; neighbours ${wins}`);
console.log(`Neighbour Dice return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: 10/36 × ${(1 + PAY).toFixed(2)})`);
