// Exact check of Low Three: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/lowthree-math.js, the same code the game uses.
import { lowTotal, returnFor, PAY, BOOST_PAY } from '../js/games/lowthree-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = lowTotal(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`rolls: ${rolls}; total of 7 or less: ${wins}`);
console.log(`Low Three return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + PAY).toFixed(2)})`);
console.log(`Low Three Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + BOOST_PAY).toFixed(2)})`);
