// Exact check of Triple Seven: enumerates all 20 × 20 × 20 = 8,000 reel stops.
// The strip, paytable and row rule come from js/games/triple-math.js, the same code the game runs.
import { STRIP, STOPS, returnFor, BOOST_PAY, rtpFor } from '../js/games/triple-math.js';

let back = 0;
let wins = 0;
const n = STOPS ** 3;
for (const a of STRIP)
  for (const b of STRIP)
    for (const c of STRIP) {
      const r = returnFor(100, [a, b, c]); // stake of 100 units, so the sum stays an exact integer
      if (r > 0) wins++;
      back += r;
    }
console.log(`reel stops: ${n} (${STOPS} per reel)`);
console.log(`winning stops: ${wins} (${((wins / n) * 100).toFixed(3)}%)`);
console.log(`Triple Seven return: ${((back / 100 / n) * 100).toFixed(4)}%`);
console.log(`Triple Seven Boost return: ${(rtpFor(BOOST_PAY) * 100).toFixed(4)}%  (player-favoured paytable, same strips)`);
