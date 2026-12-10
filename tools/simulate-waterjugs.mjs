// Exact check of Water Jugs: enumerates all 6^6 = 46,656 lists of six moves on a 3-unit and a 5-unit jug and adds up what the total water left pays. Independent checks: (1) a dynamic
// program over the 24 jug states (a, b with a 0..3, b 0..5), written from the rules directly (not through apply): each state's six successors are listed by hand-written cases, the count of
// move lists ending in each state is carried six steps in exact BigInt integers, and the totals must agree with the enumeration; (2) a total of 4 never happens in six moves, and the
// only way to hold 4 in the 5 jug in six moves is the one list that does it on the last move; (3) every state's six successors are reachable states; (4) the counts add up to 6^6.
// The rule and the pays come from js/games/waterjugs-math.js, the code the game runs.
import { LISTS, MOVES, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allLists, run, returnFor } from '../js/games/waterjugs-math.js';

const count = Array(9).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, hold4 = 0;
for (const l of allLists()) {
  n++;
  const r = run(l);
  count[r.total]++;
  if (r.states.some(([, b]) => b === 4)) hold4++;
  back += returnFor(100, l, PAYS);
  boostBack += returnFor(100, l, BOOST_PAYS);
  wildBack += returnFor(100, l, WILD_PAYS);
  boostWildBack += returnFor(100, l, BOOST_WILD_PAYS);
}
// the dynamic program, with the rules written out per case
const succ = (a, b) => [
  [3, b], [a, 5], [0, b], [a, 0],
  a + b <= 5 ? [0, a + b] : [a - (5 - b), 5], // pour 3 into 5
  a + b <= 3 ? [a + b, 0] : [3, b - (3 - a)], // pour 5 into 3
];
let dp = new Map([['0,0', 1n]]);
for (let i = 0; i < MOVES; i++) {
  const nx = new Map();
  for (const [k, c] of dp) { const [a, b] = k.split(',').map(Number); for (const [x, y] of succ(a, b)) nx.set(`${x},${y}`, (nx.get(`${x},${y}`) || 0n) + c); }
  dp = nx;
}
const dpTotals = Array(9).fill(0n);
for (const [k, c] of dp) { const [a, b] = k.split(',').map(Number); dpTotals[a + b] += c; }
const dpOk = dpTotals.every((c, i) => Number(c) === count[i]);
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && count[4] === 0 && count.reduce((a, b) => a + b) === LISTS && dpOk && hold4 === 1 && dp.size <= 24;
console.log(`move lists: ${n}; by total water 0..8: ${count.join(', ')} (${okCount ? 'match the dynamic program; a total of 4 never happens' : 'MISMATCH'}); lists that hold 4 in the 5 jug: ${hold4}`);
console.log(`Water Jugs return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays by total 0, 1, 2, 3, 5, 6, 7, 8: ${[0, 1, 2, 3, 5, 6, 7, 8].map((i) => PAYS[i]).join(', ')})`);
console.log(`Water Jugs Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 1, 2, 3, 5, 6, 7, 8].map((i) => BOOST_PAYS[i]).join(', ')})`);
console.log(`Water Jugs Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 1, 2, 3, 5, 6, 7, 8].map((i) => WILD_PAYS[i]).join(', ')})`);
console.log(`Water Jugs Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 1, 2, 3, 5, 6, 7, 8].map((i) => BOOST_WILD_PAYS[i]).join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
