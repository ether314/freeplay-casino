// Exact check of Dice Run: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/dicerun-math.js, the same code the game uses.
import { isRun, returnFor, PAY, BOOST_PAY } from '../js/games/dicerun-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = isRun(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`rolls: ${rolls}; three in a row: ${wins}`);
console.log(`Dice Run return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + PAY).toFixed(2)})`);
console.log(`Dice Run Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + BOOST_PAY).toFixed(2)})`);
