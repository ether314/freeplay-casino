// Exact check of Heads and Red: every coin result (2) against every card (52), 104 combinations.
// The rule and payout come from js/games/headsred-math.js, the same code the game uses.
import { headsAndRed, returnFor, PAY, BOOST_PAY } from '../js/games/headsred-math.js';

let combos = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const heads of [true, false])
  for (let card = 0; card < 52; card++) {
    combos++;
    const won = headsAndRed(heads, card);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`combinations: ${combos}; winning: ${wins}`);
console.log(`Heads and Red return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 1/4 × ${(1 + PAY).toFixed(2)})`);
console.log(`Heads and Red Boost return: ${((backBoost / 100 / combos) * 100).toFixed(4)}%`);
