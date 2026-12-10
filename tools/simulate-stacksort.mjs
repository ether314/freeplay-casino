// Exact check of Stack Sort: enumerates all 720 orders of six tiles, runs the stack passes until the row is sorted and adds up what the number of passes pays. Also
// checks, a second and independent way, the pass itself: one pass through a stack gives s(L n R) = s(L) s(R) n, where n is the biggest tile and L, R the tiles
// left and right of it; that recursion must agree with the stack simulation on every row of every order. And three known facts: 132 of the 720 orders (the
// Catalan number C6) are sorted by one pass or none, no order needs more than five passes, and the number needing five is 24. The rule and the pays
// come from js/games/stacksort-math.js, the code the game runs.
import { ORDERS, TILES, MAX_PASSES, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, COUNTS, allOrders, pass, passesFor, rowsFor, returnFor } from '../js/games/stacksort-math.js';

const s = (row) => {
  if (!row.length) return [];
  const m = row.indexOf(Math.max(...row));
  return [...s(row.slice(0, m)), ...s(row.slice(m + 1)), row[m]];
};
const count = Array(MAX_PASSES + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, recursionOk = true;
for (const o of allOrders()) {
  n++;
  for (const row of rowsFor(o)) if (pass(row).join() !== s(row).join()) recursionOk = false;
  const k = passesFor(o);
  count[k]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
const okCount = n === ORDERS && count.every((c, i) => c === COUNTS[i]) && count[0] + count[1] === 132 && count.length === MAX_PASSES + 1 && COUNTS.reduce((a, b) => a + b) === ORDERS;
console.log(`orders: ${n}; by passes 0..5: ${count.join(', ')} (${okCount ? 'the 132 one-pass orders are the Catalan number C6' : 'MISMATCH'}); the pass agrees with s(L n R) = s(L) s(R) n: ${recursionOk ? 'yes' : 'NO'}; pays ${PAYS.join(', ')}`);
console.log(`Stack Sort return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders)`);
console.log(`Stack Sort Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; 0 and 5 passes pay ${BOOST_PAYS[0]}x and ${BOOST_PAYS[5]}x)`);
console.log(`Stack Sort Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Stack Sort Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
void TILES;
if (!okCount || !recursionOk || back !== 69120 || boostBack !== 73440 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
