// Exact check of Seating Chart: enumerates all 10! = 3,628,800 seatings of five couples in a row of ten seats, counts the couples sitting side by side, and adds up what the count pays.
// Independent checks: (1) inclusion-exclusion: with j chosen couples all glued together, the seatings are (10 - j)! x 2^j (each glued pair is one block that can face either way), so the
// number with at least those j together, summed over the C(5,j) choices, is N_j = C(5,j) (10-j)! 2^j; the number with exactly k couples together is sum_(j>=k) (-1)^(j-k) C(j,k) N_j, in exact
// BigInt, and gives 1,263,360, 1,401,600, 710,400, 211,200, 38,400, 3,840 without looking at any seating; (2) all five together is 5! x 2^5 = 3,840; (3) the counts add up to 10!. The rule
// and the pays come from js/games/seatingchart-math.js, the code the game runs.
import { COUPLES, GUESTS, SEATINGS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allSeatings, togetherCount, returnFor } from '../js/games/seatingchart-math.js';

const count = Array(COUPLES + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const s of allSeatings()) {
  n++;
  count[togetherCount(s)]++;
  back += returnFor(100, s, PAYS);
  boostBack += returnFor(100, s, BOOST_PAYS);
  wildBack += returnFor(100, s, WILD_PAYS);
  boostWildBack += returnFor(100, s, BOOST_WILD_PAYS);
}
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const C = (a, b) => fact(a) / (fact(b) * fact(a - b));
const N = Array.from({ length: COUPLES + 1 }, (_, j) => C(COUPLES, j) * fact(GUESTS - j) * 2n ** BigInt(j));
const exact = Array.from({ length: COUPLES + 1 }, (_, k) => { let s = 0n; for (let j = k; j <= COUPLES; j++) s += ((j - k) % 2 ? -1n : 1n) * C(j, k) * N[j]; return s; });
const ieOk = exact.every((v, k) => Number(v) === count[k]);
const okCount = n === SEATINGS && count.every((c, k) => c === COUNTS[k]) && ieOk && count[5] === Number(fact(5) * 32n) && count.reduce((a, b) => a + b) === SEATINGS;
console.log(`seatings: ${n}; by couples together 0..5: ${count.join(', ')} (${okCount ? 'match inclusion-exclusion; all five together is 5! x 2^5 = 3,840' : 'MISMATCH'})`);
console.log(`Seating Chart return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} seatings; pays ${PAYS.join(', ')})`);
console.log(`Seating Chart Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Seating Chart Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Seating Chart Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== SEATINGS * 96 || boostBack !== SEATINGS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
