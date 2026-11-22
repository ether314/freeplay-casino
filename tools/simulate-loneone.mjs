// Exact check of Lone One: enumerates all 216 rolls of three dice.
// The rule and payout come from js/games/loneone-math.js, the same code the game runs.
import { ones, returnFor, PAY, BOOST_PAY } from '../js/games/loneone-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) {
      rolls++;
      const won = ones([a, b, c]) === 1;
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
    }
console.log(`rolls: ${rolls}; exactly one 1: ${wins}`);
console.log(`Lone One return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: ${wins}/216 × ${(1 + PAY).toFixed(2)})`);
let boost = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++) boost += returnFor(100, ones([a, b, c]) === 1, BOOST_PAY);
console.log(`Lone One Boost return: ${((boost / 100 / 216) * 100).toFixed(4)}%  (exact: 75/216 × ${(1 + BOOST_PAY).toFixed(2)})`);
