// Exact check of Any Pair: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/anypair-math.js, the same code the game runs.
import { anyPair, returnFor, PAY, BOOST_PAY } from '../js/games/anypair-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = anyPair(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`rolls: ${rolls}; at least two alike: ${wins}`);
console.log(`Any Pair return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + PAY).toFixed(2)})`);
console.log(`Any Pair Boost return: ${((backBoost / 100 / rolls) * 100).toFixed(4)}%`);
