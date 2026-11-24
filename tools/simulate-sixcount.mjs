// Exact check of Six Count: enumerates all 6^4 = 1,296 rolls of four dice.
// The count and payout come from js/games/sixcount-math.js, the same code the game runs.
import { PAY, sixes, returnFor, BOOST_PAY } from '../js/games/sixcount-math.js';

let rolls = 0;
let back = 0;
let boostBack = 0;
const counts = [0, 0, 0, 0, 0];
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++)
    for (let c = 1; c <= 6; c++)
      for (let d = 1; d <= 6; d++) {
        const f = [a, b, c, d];
        rolls++;
        const k = sixes(f);
        counts[k]++;
        back += returnFor(100, k); // stake of 100 units
        boostBack += returnFor(100, k, BOOST_PAY);
      }
console.log(`rolls: ${rolls}; sixes 0:${counts[0]} 1:${counts[1]} 2:${counts[2]} 3:${counts[3]} 4:${counts[4]}`);
console.log(`Six Count return: ${((back / 100 / rolls) * 100).toFixed(4)}%`);
console.log(`pays: ${Object.entries(PAY).map(([k, v]) => `${k} six${k === '1' ? '' : 'es'} ${v}:1`).join(', ')}`);
console.log(`Six Count Boost return: ${((boostBack / 100 / rolls) * 100).toFixed(4)}%  (exact: (500 × 1.28 + 150 × 2.77 + 20 × 10.61 + 54.22) / 1296)`);
