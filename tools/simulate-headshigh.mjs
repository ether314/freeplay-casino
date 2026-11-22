// Exact check of Heads and High: enumerates every coin result (2) against every die face (6), 12 combinations.
// The rule and payout come from js/games/headshigh-math.js, the same code the game uses.
import { headsAndHigh, returnFor, PAY } from '../js/games/headshigh-math.js';

let combos = 0;
let wins = 0;
let back = 0;
for (const heads of [true, false])
  for (let face = 1; face <= 6; face++) {
    combos++;
    const won = headsAndHigh(heads, face);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
  }
console.log(`combinations: ${combos}; winning: ${wins}`);
console.log(`Heads and High return: ${((back / 100 / combos) * 100).toFixed(4)}%  (exact: 3/12 × ${(1 + PAY).toFixed(2)})`);
