// Exact check of Pick a Card: every (choice, winning card) pair, each equally likely.
// The payout comes from js/games/pickcard-math.js, the same code the game uses.
import { CARDS, returnFor, PAY } from '../js/games/pickcard-math.js';

let pairs = 0;
let back = 0;
for (let choice = 0; choice < CARDS; choice++)
  for (let winner = 0; winner < CARDS; winner++) {
    pairs++;
    back += returnFor(100, choice === winner); // stake of 100 units
  }
console.log(`choices × winning cards: ${pairs}`);
console.log(`Pick a Card return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/${CARDS} × ${(1 + PAY).toFixed(2)})`);
