// Exact check of Dice Thirteen: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/dicethirteen-math.js, the same code the game runs.
import { totals13, returnFor, PAY, BOOST_PAY } from '../js/games/dicethirteen-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = totals13(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`rolls: ${rolls}; total of 13: ${wins}`);
console.log(`Dice Thirteen return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + PAY).toFixed(2)})`);
console.log(`Dice Thirteen Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%`);
