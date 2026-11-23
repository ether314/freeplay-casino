// Exact check of Tails and Even: every coin result (2) against every die face (6), 12 combinations.
// The rule and payout come from js/games/tailseven-math.js, the same code the game uses.
import { tailsAndEven, returnFor, PAY, BOOST_PAY } from '../js/games/tailseven-math.js';

let combos = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const heads of [true, false])
  for (let face = 1; face <= 6; face++) {
    combos++;
    const won = tailsAndEven(heads, face);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`combinations: ${combos}; winning: ${wins}`);
console.log(`Tails and Even return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 3/12 × ${(1 + PAY).toFixed(2)})`);
console.log(`Tails and Even Boost return: ${((backBoost / 100 / combos) * 100).toFixed(4)}%`);
