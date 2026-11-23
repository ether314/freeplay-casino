// Exact check of Majority Coins: enumerates all eight outcomes of three fair coins.
// The rule and payout come from js/games/majoritycoins-math.js, the same code the game runs.
import { majorityHeads, returnFor, PAY, BOOST_PAY } from '../js/games/majoritycoins-math.js';

let outcomes = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const a of [true, false])
  for (const b of [true, false])
    for (const c of [true, false]) {
      outcomes++;
      const won = majorityHeads(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`outcomes: ${outcomes}; two or more heads: ${wins}`);
console.log(`Majority Coins return: ${((back / 100 / outcomes) * 100).toFixed(4)}%  (exact: 4/8 × ${(1 + PAY).toFixed(2)})`);
console.log(`Majority Coins Boost return: ${((backBoost / 100 / outcomes) * 100).toFixed(4)}%`);
