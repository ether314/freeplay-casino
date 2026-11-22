// Exact check of Face Pick: every pick (1 to 6) against every roll (1 to 6), 36 pairs.
// The match rule and payout come from js/games/facepick-math.js, the same code the game uses.
import { matchFace, returnFor, PAY, BOOST_PAY } from '../js/games/facepick-math.js';

let pairs = 0;
let wins = 0;
let back = 0;
for (let pick = 1; pick <= 6; pick++)
  for (let roll = 1; roll <= 6; roll++) {
    pairs++;
    const won = matchFace(pick, roll);
    if (won) wins++;
    back += returnFor(100, won); // stake of 100 units
  }
console.log(`picks × rolls: ${pairs}; matches: ${wins}`);
console.log(`Face Pick return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact: 1/6 × ${(1 + PAY).toFixed(2)})`);
let boost = 0;
for (let pick = 1; pick <= 6; pick++)
  for (let roll = 1; roll <= 6; roll++) boost += returnFor(100, matchFace(pick, roll), BOOST_PAY);
console.log(`Face Pick Boost return: ${((boost / 100 / 36) * 100).toFixed(4)}%  (exact: 1/6 × ${(1 + BOOST_PAY).toFixed(2)})`);
