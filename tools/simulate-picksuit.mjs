// Exact check of Pick a Suit: for each of the four suits you could choose, enumerates every ordered pair of distinct cards
// from a 52-card deck (2,652 pairs), so 10,608 cases. The rule and pays come from js/games/picksuit-math.js.
import { bothSuit, returnFor, PAY, BOOST_PAY } from '../js/games/picksuit-math.js';

let cases = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let suit = 0; suit < 4; suit++)
  for (let a = 0; a < 52; a++)
    for (let b = 0; b < 52; b++) {
      if (a === b) continue;
      cases++;
      const won = bothSuit(suit, a, b);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`cases: ${cases} (4 suits × 2,652 ordered pairs); both cards the chosen suit: ${wins}`);
console.log(`Pick a Suit return: ${((back / 100 / cases) * 100).toFixed(4)}%  (exact: 78/1326 × ${(1 + PAY).toFixed(2)})`);
console.log(`Pick a Suit Boost return: ${((backBoost / 100 / cases) * 100).toFixed(4)}%  (exact: 78/1326 × ${(1 + BOOST_PAY).toFixed(2)})`);
