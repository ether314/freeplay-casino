// Exact check of Gap Fill: enumerates all C(9,3) = 84 equally likely draws of three numbers from 1 to 9 and adds up what each pays.
// The rule and the pays come from js/games/gapfill-math.js, the code the game runs.
import { DRAWS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allDraws, minGap, returnFor } from '../js/games/gapfill-math.js';

const count = [0, 0, 0, 0, 0];
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const d of allDraws()) {
  n++;
  count[minGap(d)]++;
  back += returnFor(100, d);
  boostBack += returnFor(100, d, BOOST_PAYS);
  wildBack += returnFor(100, d, WILD_PAYS);
  boostWildBack += returnFor(100, d, BOOST_WILD_PAYS);
}
if (n !== DRAWS) { console.log(`FAIL: ${n} draws, expected ${DRAWS}`); process.exit(1); }
console.log(`draws: ${n}; by smallest gap 1..4: ${count.slice(1).join(', ')} (pays ${PAYS.slice(1).join(', ')})`);
console.log(`Gap Fill return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} draws)`);
console.log(`Gap Fill Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; gap 4 pays ${BOOST_PAYS[4]}x)`);
console.log(`Gap Fill Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Gap Fill Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (wildBack !== back || boostWildBack !== boostBack) process.exit(1);
