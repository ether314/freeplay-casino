// Exact check of Subset Sum: enumerates all 9^6 = 531,441 draws of six numbers from 1 to 9 and adds up what the number of subsets that add to 10 pays. Independent checks: (1) on every
// draw the number of hitting subsets is found again by dynamic programming (the coefficient of x^10 in the product of (1 + x^number) over the six numbers); (2) the hits summed over all draws
// equal a closed form: choose s of the 6 places for the subset, the s numbers can be any ordered s-tuple of 1..9 that adds to 10, and the other 6 - s numbers are free, so the total is
// the sum over s of C(6, s) x (ordered s-tuples adding to 10) x 9^(6-s); (3) the bands are 46,134, 72,696, 105,135, 126,560, 100,095, 43,638, 27,967, 8,460, 756. The rule and the pays
// come from js/games/subsetsum-math.js, the code the game runs.
import { DRAWS, NUMBERS, TARGET, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allDraws, countFor, bandOf, returnFor } from '../js/games/subsetsum-math.js';

const dp = (nums) => {
  let poly = new Array(TARGET + 1).fill(0);
  poly[0] = 1;
  for (const a of nums) { const next = poly.slice(); for (let s = 0; s + a <= TARGET; s++) next[s + a] += poly[s]; poly = next; }
  return poly[TARGET]; // includes the empty subset only when TARGET is 0, so it counts the non-empty hitting subsets
};
const band = Array(9).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, total = 0, dpOk = true;
for (const nums of allDraws()) {
  n++;
  const k = countFor(nums);
  if (dp(nums) !== k) dpOk = false;
  total += k;
  band[bandOf(k)]++;
  back += returnFor(100, nums);
  boostBack += returnFor(100, nums, BOOST_PAYS);
  wildBack += returnFor(100, nums, WILD_PAYS);
  boostWildBack += returnFor(100, nums, BOOST_WILD_PAYS);
}
// closed form for the total number of hits: ordered s-tuples of 1..9 adding to the target, by a DP over the tuple length
const tuples = (s) => { let ways = [1, ...new Array(TARGET).fill(0)]; for (let i = 0; i < s; i++) { const next = new Array(TARGET + 1).fill(0); for (let t = 0; t <= TARGET; t++) for (let v = 1; v <= 9 && t + v <= TARGET; v++) next[t + v] += ways[t]; ways = next; } return ways[TARGET]; };
const choose = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i; return Math.round(r); };
let closed = 0;
for (let s = 1; s <= NUMBERS; s++) closed += choose(NUMBERS, s) * tuples(s) * 9 ** (NUMBERS - s);
const okCount = n === DRAWS && band.every((c, i) => c === COUNTS[i]) && total === closed;
console.log(`draws: ${n}; by band (0..6 hitting subsets, 7 to 9, 10 or more): ${band.join(', ')} (${okCount ? 'match, and the hits add up to the closed form ' + closed : 'MISMATCH'}); the dynamic programming count agrees on every draw: ${dpOk ? 'yes' : 'NO'}`);
console.log(`Subset Sum return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} draws; pays ${PAYS.join(', ')})`);
console.log(`Subset Sum Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Subset Sum Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Subset Sum Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !dpOk || back !== DRAWS * 96 || boostBack !== DRAWS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
