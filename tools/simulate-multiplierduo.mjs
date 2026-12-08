// Exact check of Multiplier Duo: enumerates all 10 x 10 = 100 equally likely pairs of a prize card and a multiplier card and adds up what each pays.
// The strips and the rule come from js/games/multiplierduo-math.js, the code the game runs.
import { PRIZES, MULTS, BOOST_PRIZES, returnFor } from '../js/games/multiplierduo-math.js';

let back = 0, boostBack = 0, n = 0, best = 0;
for (let p = 0; p < PRIZES.length; p++) for (let m = 0; m < MULTS.length; m++) {
  n++;
  back += returnFor(100, p, m);
  boostBack += returnFor(100, p, m, BOOST_PRIZES);
  best = Math.max(best, PRIZES[p] * MULTS[m]);
}
console.log(`pairs: ${n}; the top pair pays ${best.toFixed(2)}x`);
console.log(`Multiplier Duo return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} pairs)`);
console.log(`Multiplier Duo Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; the top prize is ${BOOST_PRIZES[9]}x)`);
