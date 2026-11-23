// Exact check of Cherry Scatter: enumerates all 20 x 20 x 20 = 8,000 reel stops. Rules and pays come from
// js/games/cherryscatter-math.js, the same code the game uses.
import { STOPS, BOOST_PAY, cherriesIn, returnFor } from '../js/games/cherryscatter-math.js';

let spins = 0;
let back = 0;
let backBoost = 0;
const byCount = new Array(7).fill(0);
for (let a = 0; a < STOPS; a++)
  for (let b = 0; b < STOPS; b++)
    for (let c = 0; c < STOPS; c++) {
      spins++;
      const k = cherriesIn([a, b, c]);
      byCount[k]++;
      back += returnFor(100, k); // stake of 100 units
      backBoost += returnFor(100, k, BOOST_PAY);
    }
const wins = byCount.slice(3).reduce((x, y) => x + y, 0);
console.log(`spins: ${spins}; stops showing 0..6 cherries: ${byCount.join(' / ')}; winning spins (3 or more): ${wins} (${((wins / spins) * 100).toFixed(2)}%)`);
console.log(`Cherry Scatter return: ${((back / 100 / spins) * 100).toFixed(4)}%`);
console.log(`Cherry Scatter Boost return: ${((backBoost / 100 / spins) * 100).toFixed(4)}%`);
