// Exact check of Mixed Coins: enumerates all four outcomes of two fair coins.
// The rule and payout come from js/games/mixedcoins-math.js, the same code the game runs.
import { mixed, returnFor, PAY, BOOST_PAY } from '../js/games/mixedcoins-math.js';

let outcomes = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const a of [true, false])
  for (const b of [true, false]) {
    outcomes++;
    const won = mixed(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`outcomes: ${outcomes}; mixed: ${wins}`);
console.log(`Mixed Coins return: ${((back / 100 / outcomes) * 100).toFixed(4)}%  (exact: 2/4 × ${(1 + PAY).toFixed(2)})`);
console.log(`Mixed Coins Boost return: ${((backBoost / 100 / outcomes) * 100).toFixed(4)}%`);
