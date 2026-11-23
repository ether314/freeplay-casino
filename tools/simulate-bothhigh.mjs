// Exact check of Both High: enumerates every ordered pair of different cards from a 52-card deck (52 × 51 = 2,652).
// The rule and payout come from js/games/bothhigh-math.js, the same code the game uses.
import { bothHigh, returnFor, PAY, BOOST_PAY } from '../js/games/bothhigh-math.js';

let pairs = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    pairs++;
    const won = bothHigh(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    backBoost += returnFor(100, won, BOOST_PAY);
  }
console.log(`ordered pairs: ${pairs}; both high: ${wins}`);
console.log(`Both High return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: ${wins}/2652 × ${(1 + PAY).toFixed(2)})`);
console.log(`Both High Boost return: ${((backBoost / 100 / pairs) * 100).toFixed(4)}%`);
