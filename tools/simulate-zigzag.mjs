// Exact check of Zigzag: enumerates all 720 orders of six bars of heights 1 to 6 and adds up what each pays. Also checks the closed forms: 0 turns is
// 2 orders (all climbing or all falling), 4 turns is 122 orders (twice the Euler zigzag number 61). The rule and the pays come from js/games/zigzag-math.js.
import { ORDERS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOrders, turns, returnFor } from '../js/games/zigzag-math.js';

const count = [0, 0, 0, 0, 0];
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const o of allOrders()) {
  n++;
  count[turns(o)]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
const okForm = n === ORDERS && count[0] === 2 && count[4] === 122 && count.reduce((a, b) => a + b) === ORDERS;
console.log(`orders: ${n}; by turns 0..4: ${count.join(', ')} (pays ${PAYS.join(', ')}); closed forms ${okForm ? 'match' : 'MISMATCH'}`);
console.log(`Zigzag return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders)`);
console.log(`Zigzag Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; no turns pays ${BOOST_PAYS[0]}x)`);
console.log(`Zigzag Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Zigzag Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okForm || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
