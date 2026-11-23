// Exact check of Pick a Rank: for each of the thirteen ranks you could choose, enumerates every ordered pair of distinct cards
// from a 52-card deck (2,652 pairs), so 34,476 cases. The rule and pays come from js/games/pickrank-math.js.
import { bothRank, returnFor, PAY, BOOST_PAY } from '../js/games/pickrank-math.js';

let cases = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let rank = 0; rank < 13; rank++)
  for (let a = 0; a < 52; a++)
    for (let b = 0; b < 52; b++) {
      if (a === b) continue;
      cases++;
      const won = bothRank(rank, a, b);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`cases: ${cases} (13 ranks × 2,652 ordered pairs); both cards the chosen rank: ${wins}`);
console.log(`Pick a Rank return: ${((back / 100 / cases) * 100).toFixed(4)}%  (exact: 6/1326 × ${(1 + PAY).toFixed(2)})`);
console.log(`Pick a Rank Boost return: ${((backBoost / 100 / cases) * 100).toFixed(4)}%  (exact: 6/1326 × ${(1 + BOOST_PAY).toFixed(2)})`);
