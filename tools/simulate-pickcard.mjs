// Exact check of Pick a Card: every (choice, winning card) pair, each equally likely, for the base and the boost.
// The payout comes from js/games/pickcard-math.js, the same code the game uses.
import { CARDS, returnFor, PAY, BOOST_PAY } from '../js/games/pickcard-math.js';

let pairs = 0;
let back = 0;
let boostBack = 0;
for (let choice = 0; choice < CARDS; choice++)
  for (let winner = 0; winner < CARDS; winner++) {
    pairs++;
    back += returnFor(100, choice === winner); // stake of 100 units
    boostBack += returnFor(100, choice === winner, BOOST_PAY);
  }
console.log(`choices × winning cards: ${pairs}`);
console.log(`Pick a Card return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/4 × ${(1 + PAY).toFixed(2)})`);
console.log(`Pick a Card Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/4 × ${(1 + BOOST_PAY).toFixed(2)})`);
