// Exact check of Crown Wild Triple: enumerates all 20 × 20 × 20 = 8,000 reel stops on one payline.
// The strips, wild rule and paytable come from js/games/wildtriple-math.js, the same code the game runs.
import { STRIP, STOPS, returnFor, profitFor, PAY } from '../js/games/wildtriple-math.js';

let back = 0;
let wins = 0;
const n = STOPS ** 3;
for (const a of STRIP)
  for (const b of STRIP)
    for (const c of STRIP) {
      const row = [a, b, c];
      if (profitFor(row) > 0) wins++;
      back += returnFor(100, row); // stake of 100 units
    }
console.log(`reel stops: ${n} (${STOPS} per reel); winning stops ${wins} (${((wins / n) * 100).toFixed(3)}%)`);
console.log(`Crown Wild Triple return: ${((back / 100 / n) * 100).toFixed(4)}%  (pays ${JSON.stringify(PAY)})`);
