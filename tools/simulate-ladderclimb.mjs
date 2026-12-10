// Exact check of Ladder Climb: enumerates all 8^6 = 262,144 ladders (six levels, each one of the 8 ways to place non-adjacent rungs between 5 rails) and adds up what the rail the marker
// ends on pays. Independent checks: (1) a transfer matrix: the chance of each end rail is the start vector times the product of six level matrices, in exact integers (each level matrix counts,
// for every rail, how many of the 8 choices send it to each rail), and gives the same counts 98,488, 84,144, 49,752, 20,112, 9,648; (2) every ladder is a permutation of the rails, so
// walking all five starting rails ends on five different rails; (3) the number of choices per level is the Fibonacci number F(6) = 8 (rung sets with no two neighbors among 4 gaps);
// (4) the counts add up to 8^6. The rule and the pays come from js/games/ladderclimb-math.js, the code the game runs.
import { RAILS, LEVELS, LADDERS, SETS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allLadders, pathOf, endRail, returnFor } from '../js/games/ladderclimb-math.js';

const count = Array(RAILS).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, permOk = true;
for (const l of allLadders()) {
  n++;
  count[endRail(l)]++;
  const ends = new Set();
  for (let s = 0; s < RAILS; s++) ends.add(pathOf(l, s)[LEVELS]);
  if (ends.size !== RAILS) permOk = false;
  back += returnFor(100, l);
  boostBack += returnFor(100, l, BOOST_PAYS);
  wildBack += returnFor(100, l, WILD_PAYS);
  boostWildBack += returnFor(100, l, BOOST_WILD_PAYS);
}
// transfer matrix, in exact integers
const M = Array.from({ length: RAILS }, () => new Array(RAILS).fill(0));
for (const set of SETS) for (let from = 0; from < RAILS; from++) {
  let p = from;
  for (const g of set) { if (p === g) { p = g + 1; break; } if (p === g + 1) { p = g; break; } }
  M[from][p]++;
}
let v = [1, 0, 0, 0, 0];
for (let i = 0; i < LEVELS; i++) v = v.map((_, to) => v.reduce((acc, x, from) => acc + x * M[from][to], 0));
const fib = (k) => { let a = 1, b = 1; for (let i = 0; i < k; i++) [a, b] = [b, a + b]; return a; }; // F: 1, 1, 2, 3, 5, 8
const okCount = n === LADDERS && count.every((c, i) => c === COUNTS[i]) && v.every((c, i) => c === COUNTS[i]) && SETS.length === 8 && SETS.length === fib(5) && LADDERS === SETS.length ** LEVELS && count.reduce((a, b) => a + b) === LADDERS;
console.log(`ladders: ${n}; by end rail 1..5: ${count.join(', ')} (${okCount ? 'match the transfer matrix ' + v.join(', ') + '; 8 rung choices per level = Fibonacci' : 'MISMATCH'}); every ladder permutes the five rails: ${permOk ? 'yes' : 'NO'}`);
console.log(`Ladder Climb return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} ladders; pays ${PAYS.join(', ')})`);
console.log(`Ladder Climb Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Ladder Climb Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Ladder Climb Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !permOk || back !== LADDERS * 96 || boostBack !== LADDERS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
