// Exact check of Coupon Dice: enumerates all 6^4 = 1,296 rolls of four dice, counts the different faces and adds up what each roll pays. Independent checks: (1) the counts are Stirling numbers of the
// second kind times falling factorials, S(4,k) x 6!/(6-k)! = 6, 210, 720, 360, with S computed by the recurrence S(n,k) = k S(n-1,k) + S(n-1,k-1) in BigInt; (2) inclusion-exclusion, the rolls using
// exactly k faces = sum over j of (-1)^(k-j) C(k,j) j^4 times C(6,k); (3) the lit dice are the dice that share a face (all four when every face is different). The rule and the pays come from
// js/games/coupondice-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, distinct, rollOf, scoringAt, returnFor } from '../js/games/coupondice-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (lit.length === 0 || (distinct(d) < 4 ? lit.some((i) => d.filter((x) => x === d[i]).length < 2) || lit.length + 0 !== d.filter((x) => d.filter((y) => y === x).length >= 2).length : lit.length !== 4)) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const S = (n, k) => (n === 0 && k === 0 ? 1n : n === 0 || k === 0 ? 0n : BigInt(k) * S(n - 1, k) + S(n - 1, k - 1));
const fall = (k) => { let r = 1n; for (let i = 0; i < k; i++) r *= BigInt(6 - i); return r; };
const choose = (n, k) => { let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i); return r; };
const incl = (k) => { let t = 0n; for (let j = 0; j <= k; j++) t += (BigInt((-1) ** (k - j)) * choose(k, j) * BigInt(j) ** 4n); return t * choose(6, k); };
const mnOk = [1, 2, 3, 4].every((k, i) => S(4, k) * fall(k) === BigInt(COUNTS[i]) && incl(k) === BigInt(COUNTS[i]));
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by different faces (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match S(4,k) x 6!/(6-k)! and inclusion-exclusion; the lit dice are the ones sharing a face' : 'MISMATCH'})`);
console.log(`Coupon Dice return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Coupon Dice Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Coupon Dice Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Coupon Dice Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
