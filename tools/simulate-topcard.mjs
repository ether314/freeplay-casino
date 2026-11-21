// Exact check of Top Card: every card in a 52-card deck, one draw each.
// The value rule and payout come from js/games/topcard-math.js, the same code the game runs.
import { isTop, returnFor, PAY } from '../js/games/topcard-math.js';

let wins = 0;
let back = 0;
for (let card = 0; card < 52; card++) {
  const won = isTop(card);
  if (won) wins++;
  back += returnFor(100, won); // stake of 100 units
}
console.log(`cards: 52; value 10 or more: ${wins}`);
console.log(`Top Card return: ${((back / 100 / 52) * 100).toFixed(4)}%  (exact: ${wins}/52 × ${(1 + PAY).toFixed(2)})`);
