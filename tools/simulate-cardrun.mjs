// Exact check of Card Run: enumerates all 22,100 unordered three-card hands from a 52-card deck.
// The rule and payout come from js/games/cardrun-math.js, the same code the game uses.
import { isRun, returnFor, PAY, BOOST_PAY } from '../js/games/cardrun-math.js';

let hands = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      hands++;
      const won = isRun(a, b, c);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`hands: ${hands}; three consecutive ranks: ${wins}`);
console.log(`Card Run return: ${((back / 100 / hands) * 100).toFixed(4)}%  (exact: ${wins}/${hands} × ${(1 + PAY).toFixed(2)})`);
console.log(`Card Run Boost return: ${((backBoost / 100 / hands) * 100).toFixed(4)}%  (exact: ${wins}/${hands} × ${(1 + BOOST_PAY).toFixed(2)})`);
