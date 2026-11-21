// Exact check of Suit Hunt: every card for every chosen suit (52 × 4 pairs).
// The suit rule and payout come from js/games/suithunt-math.js, the same code the game runs.
import { isSuit, returnFor, PAY, SUITS } from '../js/games/suithunt-math.js';

let back = 0;
let n = 0;
for (let suit = 0; suit < SUITS.length; suit++)
  for (let card = 0; card < 52; card++) {
    back += returnFor(100, isSuit(card, suit)); // stake of 100 units
    n++;
  }
console.log(`suit × card pairs: ${n}`);
console.log(`Suit Hunt return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact: 13/52 × ${(1 + PAY).toFixed(2)})`);
