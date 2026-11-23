// Exact check of Double Pick: for each of the six faces you could choose, enumerates all 36 rolls of two dice (216 cases).
// The rule and pays come from js/games/doublepick-math.js, the same code the game uses.
import { bothShow, returnFor, PAY, BOOST_PAY } from '../js/games/doublepick-math.js';

let cases = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let face = 1; face <= 6; face++)
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      cases++;
      const won = bothShow(face, a, b);
      if (won) wins++;
      back += returnFor(100, won); // stake of 100 units
      backBoost += returnFor(100, won, BOOST_PAY);
    }
console.log(`cases: ${cases} (6 faces × 36 rolls); both dice show the chosen face: ${wins}`);
console.log(`Double Pick return: ${((back / 100 / cases) * 100).toFixed(4)}%  (exact: 1/36 × ${(1 + PAY).toFixed(2)})`);
console.log(`Double Pick Boost return: ${((backBoost / 100 / cases) * 100).toFixed(4)}%  (exact: 1/36 × ${(1 + BOOST_PAY).toFixed(2)})`);
