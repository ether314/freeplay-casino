// Exact check of Dial Spread: enumerates all 10 x 10 x 10 = 1,000 equally likely outcomes of three dials and adds up what each pays. Also checks the count of outcomes
// with each spread against the closed form (10 for spread 0, 6 x r x (10 - r) otherwise). The rule and the pays come from js/games/dialspread-math.js.
import { OUTCOMES, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, spread, returnFor } from '../js/games/dialspread-math.js';

const count = Array(10).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const o of allOutcomes()) {
  n++;
  count[spread(o)]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
const okForm = n === OUTCOMES && count.every((c, r) => c === (r === 0 ? 10 : 6 * r * (10 - r)));
console.log(`outcomes: ${n}; by spread 0..9: ${count.join(', ')} (${okForm ? 'matches the closed form' : 'MISMATCH'}); pays ${PAYS.join(', ')}`);
console.log(`Dial Spread return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} outcomes)`);
console.log(`Dial Spread Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; three equal dials pay ${BOOST_PAYS[0]}x)`);
console.log(`Dial Spread Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Dial Spread Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okForm || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
