// Exact check of Double Heads: enumerates all four outcomes of two fair coins.
// The rule and payout come from js/games/doubleheads-math.js, the same code the game runs.
import { bothHeads, returnFor, PAY, BOOST_PAY } from '../js/games/doubleheads-math.js';

let outcomes = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const a of [true, false])
  for (const b of [true, false]) {
    outcomes++;
    const won = bothHeads(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`outcomes: ${outcomes}; two heads: ${wins}`);
console.log(`Double Heads return: ${((back / 100 / outcomes) * 100).toFixed(4)}%  (exact: 1/4 × ${(1 + PAY).toFixed(2)})`);
console.log(`Double Heads Boost return: ${((backBoost / 100 / outcomes) * 100).toFixed(4)}%`);
