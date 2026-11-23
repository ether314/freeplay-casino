// Exact check of Big Die: enumerates all six faces of one die.
// The rule and payout come from js/games/bigdie-math.js, the same code the game runs.
import { isBig, returnFor, PAY, BOOST_PAY } from '../js/games/bigdie-math.js';

let faces = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let f = 1; f <= 6; f++) {
  faces++;
  const won = isBig(f);
  if (won) wins++;
  back += returnFor(100, won); // stake of 100 units
  backBoost += returnFor(100, won, BOOST_PAY);
}
console.log(`faces: ${faces}; 5 or 6: ${wins}`);
console.log(`Big Die return: ${((back / 100 / faces) * 100).toFixed(4)}%  (exact: 2/6 × ${(1 + PAY).toFixed(2)})`);
console.log(`Big Die Boost return: ${((backBoost / 100 / faces) * 100).toFixed(4)}%`);
