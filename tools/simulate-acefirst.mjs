// Exact check of Ace First: enumerates all C(52,4) = 270,725 placements of the four aces in a 52-card deck.
// The first ace's position gives the cards before it; the rule and payouts come from js/games/acefirst-math.js.
import { returnFor, PAY, BOOST_PAY } from '../js/games/acefirst-math.js';

let placements = 0;
let back = 0;
let backBoost = 0;
const byCount = [0, 0, 0, 0]; // placements with 0, 1, 2 or 3+ cards before the first ace
for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++)
      for (let d = c + 1; d < 52; d++) {
        placements++;
        const before = a; // every position before the first ace holds a non-ace card
        byCount[Math.min(before, 3)]++;
        back += returnFor(100, before); // stake of 100 units
        backBoost += returnFor(100, before, BOOST_PAY);
      }
console.log(`placements: ${placements}; cards before the first ace 0 / 1 / 2 / 3+: ${byCount.join(' / ')}`);
console.log(`Ace First return: ${((back / 100 / placements) * 100).toFixed(4)}%  (pays ${PAY.map((p) => (1 + p).toFixed(2)).join(' / ')} × for 0 / 1 / 2 cards)`);
console.log(`Ace First Boost return: ${((backBoost / 100 / placements) * 100).toFixed(4)}%  (pays ${BOOST_PAY.map((p) => (1 + p).toFixed(2)).join(' / ')} × for 0 / 1 / 2 cards)`);
