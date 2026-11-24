// Exact check of Neighbour Dice and its boost: enumerates all 36 rolls of two dice, for the base pay and the boost pay.
// The rule and payouts come from js/games/neighbour-math.js, the same code the game runs.
import { isNeighbour, returnFor, PAY, BOOST_PAY } from '../js/games/neighbour-math.js';

let rolls = 0;
let wins = 0;
let back = 0;
let boostBack = 0;
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    const won = isNeighbour(a, b);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
    boostBack += returnFor(100, won, BOOST_PAY);
  }
console.log(`rolls: ${rolls}; neighbours ${wins}`);
console.log(`Neighbour Dice return: ${((back / 100 / rolls) * 100).toFixed(4)}%  (exact: 10/36 × ${(1 + PAY).toFixed(2)})`);
console.log(`Neighbour Dice Boost return: ${((boostBack / 100 / rolls) * 100).toFixed(4)}%  (closest two-decimal pay to 102%: 10/36 × ${(1 + BOOST_PAY).toFixed(2)})`);
