// Exact check of Tightrope: enumerates all 2^14 = 16,384 coin-flip lists, walks the marker from 0 until it reaches -3 or +3 (or 14 flips pass), and adds up what the step it fell on pays.
// Independent checks: (1) a dynamic program over (step, position) with absorbing edges at -3 and +3, written separately in exact BigInt: the paths absorbed at each step, counted with the
// 2^(14 - t) completions of the unused flips, must match; (2) the counts form a geometric sequence, 4,096 = 2^12, 3,072 = 3 x 2^10, 2,304 = 9 x 2^8, 1,728 = 27 x 2^6, 1,296 = 81 x 2^4, 972 = 243 x 2^2 (each later fall is three quarters of the one before, because from the middle of the rope two more steps keep it on in 3 of 4 paths), and the 2,916 that stay on are 729 x 4; (3) falling left and right are
// equally likely (symmetry); (4) the counts add up to 2^14. The rule and the pays come from js/games/tightrope-math.js, the code the game runs.
import { EDGE, STEPS, LISTS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, flipsOf, walk, bandOf, returnFor } from '../js/games/tightrope-math.js';

const count = Array(7).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, left = 0, right = 0;
for (let id = 0; id < LISTS; id++) {
  n++;
  const w = walk(flipsOf(id));
  count[bandOf(w)]++;
  if (w.side === 'left') left++; else if (w.side === 'right') right++;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// dynamic program with absorbing edges
let dp = new Map([[0, 1n]]);
const absorbed = Array(STEPS + 1).fill(0n);
for (let t = 1; t <= STEPS; t++) {
  const nx = new Map();
  for (const [p, c] of dp) for (const d of [-1, 1]) {
    const q = p + d;
    if (Math.abs(q) === EDGE) absorbed[t] += c * 2n ** BigInt(STEPS - t);
    else nx.set(q, (nx.get(q) || 0n) + c);
  }
  dp = nx;
}
let alive = 0n; for (const c of dp.values()) alive += c;
const dpCounts = [3, 5, 7, 9, 11, 13].map((t) => absorbed[t]).concat([alive]);
const dpOk = dpCounts.every((c, i) => Number(c) === count[i]) && [1, 2, 4, 6, 8, 10, 12, 14].every((t) => absorbed[t] === 0n);
const geomOk = count[0] === 2 ** 12 && count[1] === 3 * 2 ** 10 && count[2] === 9 * 2 ** 8 && count[3] === 27 * 2 ** 6 && count[4] === 81 * 2 ** 4 && count[5] === 243 * 4 && count[6] === 729 * 4;
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && dpOk && geomOk && left === right && count.reduce((a, b) => a + b) === LISTS;
console.log(`lists: ${n}; by outcome (fell on step 3, 5, 7, 9, 11, 13, stayed on): ${count.join(', ')} (${okCount ? 'match the dynamic program and the 3/4 ratio; left and right falls are equally likely (' + left + ' each)' : 'MISMATCH'})`);
console.log(`Tightrope return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays ${PAYS.join(', ')})`);
console.log(`Tightrope Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Tightrope Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tightrope Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
