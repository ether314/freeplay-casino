// Exact check of Pick a Coin: every (choice, winning coin) pair, each equally likely, for the base and the boost.
// The payout comes from js/games/pickcoin-math.js, the same code the game uses.
import { COINS, returnFor, PAY, BOOST_PAY } from '../js/games/pickcoin-math.js';

let pairs = 0;
let back = 0;
let boostBack = 0;
for (let choice = 0; choice < COINS; choice++)
  for (let winner = 0; winner < COINS; winner++) {
    pairs++;
    back += returnFor(100, choice === winner); // stake of 100 units
    boostBack += returnFor(100, choice === winner, BOOST_PAY);
  }
console.log(`choices × winning coins: ${pairs}`);
console.log(`Pick a Coin return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/3 × ${(1 + PAY).toFixed(2)})`);
console.log(`Pick a Coin Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/3 × ${(1 + BOOST_PAY).toFixed(2)})`);
