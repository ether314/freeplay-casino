// Exact check of Lucky Doubles: enumerates all 36 rolls of two dice.
// The matching rule and payout come from js/games/doubles-math.js, the same code the game runs.
import { isDouble, returnFor, PAY, BOOST_PAY } from '../js/games/doubles-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = isDouble(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`rolls: ${rolls}; doubles ${wins}`);
console.log(`Lucky Doubles return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: 6/36 × ${(1 + PAY).toFixed(2)})`);
console.log(`Lucky Doubles Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%`);
