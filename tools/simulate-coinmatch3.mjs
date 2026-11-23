// Exact check of Coin Match Three: enumerates all eight outcomes of three fair coins.
// The rule and payout come from js/games/coinmatch3-math.js, the same code the game uses.
import { allMatch, returnFor, PAY, BOOST_PAY } from '../js/games/coinmatch3-math.js';

let outcomes = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (const a of [true, false])
  for (const b of [true, false])
    for (const c of [true, false]) {
      outcomes++;
      const won = allMatch(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`outcomes: ${outcomes}; all matching: ${wins}`);
console.log(`Coin Match Three return: ${((back / 100 / outcomes) * 100).toFixed(4)}%  (exact: ${wins}/8 × ${(1 + PAY).toFixed(2)})`);
console.log(`Coin Match Three Boost return: ${((backBoost / 100 / outcomes) * 100).toFixed(4)}%  (exact: ${wins}/8 × ${(1 + BOOST_PAY).toFixed(2)})`);
