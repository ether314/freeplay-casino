// Exact check of Odd Die: enumerates all six faces of one die.
// The rule and payout come from js/games/odddie-math.js, the same code the game runs.
import { isOddFace, returnFor, PAY, BOOST_PAY } from '../js/games/odddie-math.js';

let faces = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let f = 1; f <= 6; f++) {
  faces++;
  const won = isOddFace(f);
  if (won) wins++;
  back += returnFor(100, won); // stake of 100 units
  backBoost += returnFor(100, won, BOOST_PAY);
}
console.log(`faces: ${faces}; odd: ${wins}`);
console.log(`Odd Die return: ${((back / 100 / faces) * 100).toFixed(4)}%  (exact: 3/6 × ${(1 + PAY).toFixed(2)})`);
console.log(`Odd Die Boost return: ${((backBoost / 100 / faces) * 100).toFixed(4)}%`);
