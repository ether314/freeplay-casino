// Exact check of Just One Big: enumerates all 36 rolls of two dice.
// The rule and payout come from js/games/justonebig-math.js, the same code the game runs.
import { justOneBig, returnFor, PAY, BOOST_PAY } from '../js/games/justonebig-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = justOneBig(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`rolls: ${rolls}; exactly one 5 or 6: ${wins}`);
console.log(`Just One Big return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/36 × ${(1 + PAY).toFixed(2)})`);
console.log(`Just One Big Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%`);
