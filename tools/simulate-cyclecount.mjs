// Exact check of Cycle Count: enumerates all 120 arrangements of five tiles in five slots and adds up what each pays. Also checks the number of arrangements
// with 1 to 5 cycles against the Stirling numbers of the first kind (24, 50, 35, 10, 1). The rule and the pays come from js/games/cyclecount-math.js.
import { ARRANGEMENTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allArrangements, cycles, returnFor } from '../js/games/cyclecount-math.js';

const count = [0, 0, 0, 0, 0, 0];
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const a of allArrangements()) {
  n++;
  count[cycles(a)]++;
  back += returnFor(100, a);
  boostBack += returnFor(100, a, BOOST_PAYS);
  wildBack += returnFor(100, a, WILD_PAYS);
  boostWildBack += returnFor(100, a, BOOST_WILD_PAYS);
}
const stirling = [0, 24, 50, 35, 10, 1];
const okForm = n === ARRANGEMENTS && count.every((c, i) => c === stirling[i]);
console.log(`arrangements: ${n}; by cycles 1..5: ${count.slice(1).join(', ')} (${okForm ? 'matches the Stirling numbers' : 'MISMATCH'}); pays ${PAYS.slice(1).join(', ')}`);
console.log(`Cycle Count return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} arrangements)`);
console.log(`Cycle Count Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; five cycles pays ${BOOST_PAYS[5]}x)`);
console.log(`Cycle Count Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Cycle Count Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okForm || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
