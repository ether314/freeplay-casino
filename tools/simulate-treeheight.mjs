// Exact check of Tree Height: enumerates all 5,040 orders of the keys 1 to 7, grows the binary search tree of each and adds up what its height pays. Also checks
// the number of orders with each height (80, 2,240, 2,048, 608, 64), a second way: the number of orders that give a tree is counted by recursion on the root
// (the root k splits the other keys into k-1 smaller and 7-k bigger, interleaved in C(6, k-1) ways), and a chain (height 7) must come from exactly
// 2^6 = 64 orders. The rule and the pays come from js/games/treeheight-math.js, the code the game runs.
import { ORDERS, KEYS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, COUNTS, allOrders, height, returnFor } from '../js/games/treeheight-math.js';

const count = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const o of allOrders()) {
  n++;
  count[height(o)] = (count[height(o)] || 0) + 1;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
// second method: f(m)[h] = orders of m keys whose tree has height h; the root splits the rest into a left part and a right part and the two orders interleave
const choose = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i; return Math.round(r); };
const memo = new Map();
function f(m) {
  if (memo.has(m)) return memo.get(m);
  const out = {};
  if (m === 0) out[0] = 1;
  else for (let l = 0; l < m; l++) {
    const r = m - 1 - l;
    const ways = choose(m - 1, l);
    for (const [hl, cl] of Object.entries(f(l))) for (const [hr, cr] of Object.entries(f(r))) {
      const hh = 1 + Math.max(Number(hl), Number(hr));
      out[hh] = (out[hh] || 0) + ways * cl * cr;
    }
  }
  memo.set(m, out);
  return out;
}
const second = f(KEYS);
const okCount = n === ORDERS && Object.keys(COUNTS).every((h) => count[h] === COUNTS[h] && second[h] === COUNTS[h]) && Object.keys(count).length === Object.keys(COUNTS).length;
console.log(`orders: ${n}; by tree height 3..7: ${[3, 4, 5, 6, 7].map((h) => count[h]).join(', ')} (${okCount ? 'matches the recursion on the root' : 'MISMATCH'}); pays ${PAYS.slice(3).join(', ')}`);
console.log(`Tree Height return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders)`);
console.log(`Tree Height Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; heights 3 and 7 pay ${BOOST_PAYS[3]}x and ${BOOST_PAYS[7]}x)`);
console.log(`Tree Height Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(3).join(', ')})`);
console.log(`Tree Height Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(3).join(', ')})`);
if (!okCount || back !== 483840 || boostBack !== 514080 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
