// Exact check of Seven or Eleven: enumerates all 36 rolls of two dice.
// The rule and payout come from js/games/sevenoreleven-math.js, the same code the game uses.
import { sevenOrEleven, returnFor, PAY } from '../js/games/sevenoreleven-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = sevenOrEleven(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
  }
console.log(`rolls: ${rolls}; total of 7 or 11: ${wins}`);
console.log(`Seven or Eleven return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/36 × ${(1 + PAY).toFixed(2)})`);
