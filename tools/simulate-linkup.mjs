// Exact check of Link Up: enumerates all C(28, 7) = 1,184,040 sets of seven links among eight points, finds the groups with union-find and adds up what the
// size of the biggest group pays. Second, independent checks: (1) the groups found by a breadth-first search from each point agree with union-find on every
// set; (2) a biggest group of 8 means the seven links connect all eight points, which makes them a spanning tree, and Cayley's formula counts those: 8^6 = 262,144,
// so exactly that many sets must have a biggest group of 8; (3) the sets by size of the biggest group are 280, 27,720, 85,456, 262,080, 546,360, 262,144.
// The rule and the pays come from js/games/linkup-math.js, the code the game runs.
import { SETS, PAIRS, POINTS, COUNTS, SIZES, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allSets, groupsOf, biggest, returnFor } from '../js/games/linkup-math.js';

const bfsBiggest = (set) => {
  const adj = Array.from({ length: POINTS }, () => []);
  for (const i of set) { const [a, b] = PAIRS[i]; adj[a].push(b); adj[b].push(a); }
  const seen = new Array(POINTS).fill(false);
  let top = 0;
  for (let s = 0; s < POINTS; s++) {
    if (seen[s]) continue;
    let size = 0;
    const queue = [s];
    seen[s] = true;
    while (queue.length) { const v = queue.shift(); size++; for (const w of adj[v]) if (!seen[w]) { seen[w] = true; queue.push(w); } }
    top = Math.max(top, size);
  }
  return top;
};
const count = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bfsOk = true;
for (const set of allSets()) {
  n++;
  const g = biggest(set);
  count[g] = (count[g] || 0) + 1;
  if (bfsBiggest(set) !== g) bfsOk = false;
  back += returnFor(100, set);
  boostBack += returnFor(100, set, BOOST_PAYS);
  wildBack += returnFor(100, set, WILD_PAYS);
  boostWildBack += returnFor(100, set, BOOST_WILD_PAYS);
}
const cayley = 8 ** 6;
const okCount = n === SETS && SIZES.every((s) => count[s] === COUNTS[s]) && Object.keys(count).length === SIZES.length && count[8] === cayley;
console.log(`sets: ${n}; by biggest group ${SIZES.join(', ')}: ${SIZES.map((s) => count[s]).join(', ')} (${okCount ? 'match, and the 8-point ones equal the spanning trees, 8^6 = ' + cayley : 'MISMATCH'}); breadth-first search agrees with union-find: ${bfsOk ? 'yes' : 'NO'}`);
console.log(`Link Up return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} sets; pays ${SIZES.map((s) => PAYS[s]).join(', ')})`);
console.log(`Link Up Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${SIZES.map((s) => BOOST_PAYS[s]).join(', ')})`);
console.log(`Link Up Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${SIZES.map((s) => WILD_PAYS[s]).join(', ')})`);
console.log(`Link Up Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${SIZES.map((s) => BOOST_WILD_PAYS[s]).join(', ')})`);
void groupsOf;
if (!okCount || !bfsOk || back !== 113667840 || boostBack !== 120772080 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
