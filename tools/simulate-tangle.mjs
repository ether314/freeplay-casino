// Exact check of Tangle: enumerates all 120 orders of five tiles and adds up what each pays. Also checks the number of orders with each count of
// inversions (the Mahonian numbers 1, 4, 9, 15, 20, 22, 20, 15, 9, 4, 1). The rule and the pays come from js/games/tangle-math.js.
import { ORDERS, PAYS, BOOST_PAYS, allOrders, inversions, returnFor } from '../js/games/tangle-math.js';

const count = Array(11).fill(0);
let n = 0, back = 0, boostBack = 0;
for (const o of allOrders()) {
  n++;
  count[inversions(o)]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
}
const mahonian = [1, 4, 9, 15, 20, 22, 20, 15, 9, 4, 1];
const okForm = n === ORDERS && count.every((c, i) => c === mahonian[i]);
console.log(`orders: ${n}; by inversions 0..10: ${count.join(', ')} (${okForm ? 'matches the Mahonian numbers' : 'MISMATCH'}); pays by distance from the middle ${PAYS.join(', ')}`);
console.log(`Tangle return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders)`);
console.log(`Tangle Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; the extremes pay ${BOOST_PAYS[0]}x)`);
if (!okForm) process.exit(1);
