// Exact check of Balance Beam: enumerates all C(6,3) = 20 equally likely splits of the chips 1 to 6 into a left pan and a right pan and adds up what each pays.
// The rule and the pays come from js/games/balancebeam-math.js, the code the game runs.
import { SPLITS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allSplits, difference, returnFor } from '../js/games/balancebeam-math.js';

const count = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const left of allSplits()) {
  n++;
  count[difference(left)] = (count[difference(left)] || 0) + 1;
  back += returnFor(100, left);
  boostBack += returnFor(100, left, BOOST_PAYS);
  wildBack += returnFor(100, left, WILD_PAYS);
  boostWildBack += returnFor(100, left, BOOST_WILD_PAYS);
}
if (n !== SPLITS) { console.log(`FAIL: ${n} splits, expected ${SPLITS}`); process.exit(1); }
console.log(`splits: ${n}; by difference ${Object.keys(count).join(', ')}: ${Object.values(count).join(', ')} (pays ${Object.keys(count).map((k) => PAYS[k]).join(', ')})`);
console.log(`Balance Beam return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} splits)`);
console.log(`Balance Beam Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; a difference of 9 pays ${BOOST_PAYS[9]}x)`);
console.log(`Balance Beam Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${Object.values(WILD_PAYS).join(', ')})`);
console.log(`Balance Beam Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${Object.values(BOOST_WILD_PAYS).join(', ')})`);
if (wildBack !== back || boostWildBack !== boostBack) process.exit(1);
