// Exact check of Triple Pick: for each of the six faces you could choose, enumerates all 216 rolls of three dice (1,296 cases).
// The rule and pays come from js/games/triplepick-math.js, the same code the game uses.
import { allShow, returnFor, PAY, BOOST_PAY } from '../js/games/triplepick-math.js';

let cases = 0;
let wins = 0;
let back = 0;
let backBoost = 0;
for (let face = 1; face <= 6; face++)
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      for (let c = 1; c <= 6; c++) {
        cases++;
        const won = allShow(face, a, b, c);
        if (won) wins++;
        back += returnFor(100, won); // stake of 100 units
        backBoost += returnFor(100, won, BOOST_PAY);
      }
console.log(`cases: ${cases} (6 faces × 216 rolls); all three dice show the chosen face: ${wins}`);
console.log(`Triple Pick return: ${((back / 100 / cases) * 100).toFixed(4)}%  (exact: 1/216 × ${(1 + PAY).toFixed(2)})`);
console.log(`Triple Pick Boost return: ${((backBoost / 100 / cases) * 100).toFixed(4)}%  (exact: 1/216 × ${(1 + BOOST_PAY).toFixed(2)})`);
