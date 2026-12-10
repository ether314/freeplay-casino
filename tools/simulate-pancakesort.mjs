// Exact check of Pancake Sort: enumerates all 720 orders of six pancakes and adds up what the fewest flips to sort each stack pays. The game finds the fewest flips with
// a breadth-first search outward from the sorted stack; here each stack's fewest flips are found again a different way, by iterative deepening depth-first search from the
// stack itself (the shortest solution is the first depth at which a search of flips reaches the sorted stack), and the game's own solution is replayed flip by flip and must sort
// the stack in exactly that many flips. Known facts: no stack needs more than 7 flips (the pancake number of 6), and the orders by fewest flips are 1, 5, 20, 79,
// 199, 281, 133, 2. The rule and the pays come from js/games/pancakesort-math.js, the code the game runs.
import { PANCAKES, ORDERS, MAX_FLIPS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, SORTED, allOrders, flip, flipsFor, solve, returnFor } from '../js/games/pancakesort-math.js';

const isSorted = (s) => s.every((x, i) => x === i + 1);
const reaches = (s, depth) => {
  if (isSorted(s)) return true;
  if (depth === 0) return false;
  for (let k = 2; k <= PANCAKES; k++) if (reaches(flip(s, k), depth - 1)) return true;
  return false;
};
const deepening = (s) => { for (let d = 0; d <= MAX_FLIPS + 1; d++) if (reaches(s, d)) return d; return -1; };

const count = Array(MAX_FLIPS + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, deepOk = true, replayOk = true;
for (const o of allOrders()) {
  n++;
  const f = flipsFor(o);
  if (deepening(o) !== f) deepOk = false;
  let s = o.slice();
  const plan = solve(o);
  for (const k of plan) s = flip(s, k);
  if (plan.length !== f || !isSorted(s)) replayOk = false;
  count[f]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
const okCount = n === ORDERS && count.every((c, i) => c === COUNTS[i]) && COUNTS.reduce((a, b) => a + b) === ORDERS && isSorted(SORTED);
console.log(`orders: ${n}; by fewest flips 0..7: ${count.join(', ')} (${okCount ? 'match, none needs more than 7' : 'MISMATCH'}); iterative deepening agrees with the breadth-first search: ${deepOk ? 'yes' : 'NO'}; the played solution sorts in exactly that many flips: ${replayOk ? 'yes' : 'NO'}`);
console.log(`Pancake Sort return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders; pays ${PAYS.join(', ')})`);
console.log(`Pancake Sort Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Pancake Sort Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Pancake Sort Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !deepOk || !replayOk || back !== 69120 || boostBack !== 73440 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
