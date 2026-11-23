// Exact check of Ace or King: every card in a 52-card deck, one draw each.
// The rule and payout come from js/games/aceorking-math.js, the same code the game uses.
import { isAceOrKing, returnFor, PAY, BOOST_PAY } from '../js/games/aceorking-math.js';

let wins = 0;
let back = 0;
let backBoost = 0;
for (let card = 0; card < 52; card++) {
  const won = isAceOrKing(card);
  if (won) wins++;
  back += returnFor(100, won); // stake of 100 units
  backBoost += returnFor(100, won, BOOST_PAY);
}
console.log(`cards: 52; aces and kings: ${wins}`);
console.log(`Ace or King return: ${((back / 100 / 52) * 100).toFixed(4)}%  (exact: ${wins}/52 × ${(1 + PAY).toFixed(2)})`);
console.log(`Ace or King Boost return: ${((backBoost / 100 / 52) * 100).toFixed(4)}%`);
