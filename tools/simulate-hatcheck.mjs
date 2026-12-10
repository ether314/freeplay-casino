// Exact check of Hat Check: enumerates all 7! = 5,040 ways to hand seven hats back and counts the guests who get their own, then adds up what the count pays. Independent checks: (1) the derangement
// numbers by their recurrence D(n) = (n - 1) (D(n-1) + D(n-2)) (1, 0, 1, 2, 9, 44, 265, 1,854), and the number of returns with exactly k right is C(7,k) D(7-k): 1,854 / 1,855 / 924 / 315 / 70 / 21 / 0 / 1,
// in exact BigInt, without looking at any return; (2) inclusion-exclusion: D(n) = sum over j of (-1)^j n!/j!; (3) the mean number right is exactly 1 (the sum of k x count is 7!) and the variance is
// exactly 1 (the sum of k^2 x count is 2 x 7!), as for any n; (4) exactly 6 right never happens; (5) the counts add up to 7!. The rule and the pays come from js/games/hatcheck-math.js, the code the
// game runs.
import { GUESTS, RETURNS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allReturns, rightCount } from '../js/games/hatcheck-math.js';

const count = Array(GUESTS + 1).fill(0);
let n = 0;
const pays = { calm: PAYS, boost: BOOST_PAYS, wild: WILD_PAYS, boostWild: BOOST_WILD_PAYS };
const back = { calm: 0, boost: 0, wild: 0, boostWild: 0 };
for (const hats of allReturns()) {
  n++;
  const k = rightCount(hats);
  count[k]++;
}
for (const [name, tbl] of Object.entries(pays)) back[name] = count.reduce((s, c, k) => s + c * Math.round(100 * tbl[k]), 0);
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const C = (a, b) => fact(a) / (fact(b) * fact(a - b));
const D = [1n, 0n]; for (let m = 2; m <= GUESTS; m++) D[m] = BigInt(m - 1) * (D[m - 1] + D[m - 2]);
const recOk = count.every((c, k) => BigInt(c) === C(GUESTS, k) * D[GUESTS - k]);
const ie = (m) => { let s = 0n; for (let j = 0; j <= m; j++) s += (j % 2 ? -1n : 1n) * (fact(m) / fact(j)); return s; };
const ieOk = D.every((d, m) => d === ie(m));
const meanOk = count.reduce((s, c, k) => s + k * c, 0) === RETURNS;
const varOk = count.reduce((s, c, k) => s + k * k * c, 0) === 2 * RETURNS;
const okCount = n === RETURNS && count.every((c, k) => c === COUNTS[k]) && recOk && ieOk && meanOk && varOk && count[6] === 0 && count.reduce((a, b) => a + b) === RETURNS;
console.log(`returns: ${n}; by guests right 0..7: ${count.join(', ')} (${okCount ? 'match C(7,k) D(7-k); the derangement numbers agree by recurrence and inclusion-exclusion; mean and variance of the count are exactly 1' : 'MISMATCH'})`);
console.log(`Hat Check return: ${((back.calm / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} returns; pays ${PAYS.join(', ')})`);
console.log(`Hat Check Boost return: ${((back.boost / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Hat Check Wild return: ${((back.wild / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Hat Check Boost Wild return: ${((back.boostWild / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back.calm !== RETURNS * 96 || back.boost !== RETURNS * 102 || back.wild !== back.calm || back.boostWild !== back.boost) process.exit(1);
