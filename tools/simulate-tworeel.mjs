// Exact check of Twin Reels: enumerates all 10 × 10 = 100 reel stops on one payline.
// The strips, pair rule and paytable come from js/games/tworeel-math.js, the same code the game runs.
import { STRIP, STOPS, returnFor, PAY, BOOST_PAY } from '../js/games/tworeel-math.js';

let back = 0;
let wins = 0;
const n = STOPS ** 2;
for (const a of STRIP)
  for (const b of STRIP) {
    if (returnFor(100, [a, b]) > 0) wins++;
    back += returnFor(100, [a, b]); // stake of 100 units
  }
console.log(`reel stops: ${n} (${STOPS} per reel); winning stops ${wins}`);
console.log(`Twin Reels return: ${((back / 100 / n) * 100).toFixed(4)}%  (pays ${JSON.stringify(PAY)})`);
let boost = 0;
for (const a of STRIP) for (const b of STRIP) boost += returnFor(100, [a, b], BOOST_PAY);
console.log(`Twin Reels Boost return: ${((boost / 100 / n) * 100).toFixed(4)}%  (pays ${JSON.stringify(BOOST_PAY)})`);
