// Exact check of Quad Heads: enumerates all sixteen outcomes of four fair coins.
// The rule and payout come from js/games/quadheads-math.js, the same code the game runs.
import { allFourHeads, returnFor, PAY, BOOST_PAY } from '../js/games/quadheads-math.js';

let outcomes = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const a of [true, false])
  for (const b of [true, false])
    for (const c of [true, false])
      for (const d of [true, false]) {
        outcomes++;
        const won = allFourHeads(a, b, c, d);
        if (won) wins++;
        back += returnFor(100, won); // stake of 100 units
        backBoost += returnFor(100, won, BOOST_PAY);
      }
console.log(`outcomes: ${outcomes}; four heads: ${wins}`);
console.log(`Quad Heads return: ${((back / 100 / outcomes) * 100).toFixed(4)}%  (exact: 1/16 × ${(1 + PAY).toFixed(2)})`);
console.log(`Quad Heads Boost return: ${((backBoost / 100 / outcomes) * 100).toFixed(4)}%  (exact: 1/16 × ${(1 + BOOST_PAY).toFixed(2)})`);
