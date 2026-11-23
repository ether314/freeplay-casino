// Exact check of Ace Hunt: every card in a 52-card deck, one draw each.
// The ace rule and payout come from js/games/acehunt-math.js, the same code the game runs.
import { isAce, returnFor, PAY, BOOST_PAY } from '../js/games/acehunt-math.js';

let aces = 0;
let back = 0;
let backBoost = 0;
for (let card = 0; card < 52; card++) {
  const won = isAce(card);
  if (won) aces++;
  back += returnFor(100, won); // stake of 100 units
  backBoost += returnFor(100, won, BOOST_PAY);
}
console.log(`cards: 52; aces ${aces}`);
console.log(`Ace Hunt return: ${((back / 100 / 52) * 100).toFixed(4)}%  (exact: 4/52 × ${(1 + PAY).toFixed(1)})`);
console.log(`Ace Hunt Boost return: ${((backBoost / 100 / 52) * 100).toFixed(4)}%`);
