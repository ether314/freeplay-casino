// Exact check of Pick a Coin: every (choice, winning coin) pair, each equally likely.
// The payout comes from js/games/pickcoin-math.js, the same code the game uses.
import { COINS, returnFor, PAY } from '../js/games/pickcoin-math.js';

let pairs = 0;
let back = 0;
for (let choice = 0; choice < COINS; choice++)
  for (let winner = 0; winner < COINS; winner++) {
    pairs++;
    back += returnFor(100, choice === winner); // stake of 100 units
  }
console.log(`choices × winning coins: ${pairs}`);
console.log(`Pick a Coin return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/${COINS} × ${(1 + PAY).toFixed(2)})`);
