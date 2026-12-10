// Exact check of Multiplier Duo: enumerates all 10 x 10 = 100 equally likely pairs of a prize card and a multiplier card and adds up what each pays.
// The strips and the rule come from js/games/multiplierduo-math.js, the code the game runs.
import { PRIZES, MULTS, BOOST_PRIZES, WILD, BOOST_WILD, returnFor } from '../js/games/multiplierduo-math.js';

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
// the Wild strips: different cards, the same averages, so the same return
let wildBack = 0, boostWildBack = 0;
for (let p = 0; p < 10; p++) for (let m = 0; m < 10; m++) {
  wildBack += returnFor(100, p, m, WILD.prizes, WILD.mults);
  boostWildBack += returnFor(100, p, m, BOOST_WILD.prizes, BOOST_WILD.mults);
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
console.log(`Multiplier Duo Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; average prize ${avg(WILD.prizes).toFixed(2)} x average multiplier ${avg(WILD.mults).toFixed(2)}; the best pair pays ${(Math.max(...WILD.prizes) * Math.max(...WILD.mults)).toFixed(2)}x)`);
console.log(`Multiplier Duo Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; average prize ${avg(BOOST_WILD.prizes).toFixed(2)})`);
if (wildBack !== back || boostWildBack !== boostBack) { console.log('FAIL: a Wild strip set does not return what its Calm set does'); process.exit(1); }
