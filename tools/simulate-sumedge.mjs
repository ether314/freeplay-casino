// Exact check of Sum Edge: enumerates all 6^3 = 216 rolls of three dice, ranks each sum by its distance from the middle (10.5) and adds up what each roll pays. Independent checks: (1) the number of
// rolls with each sum 3..18 agrees with the coefficients of (x + x^2 + ... + x^6)^3, multiplied out in BigInt without looking at a roll (1, 3, 6, 10, 15, 21, 25, 27, 27, 25, 21, 15, 10, 6, 3, 1); (2) the
// four bands add those coefficients: 8 / 32 / 72 / 104; (3) the sums are symmetric about 10.5 (the coefficient of s equals that of 21 - s). The rule and the pays come from js/games/sumedge-math.js.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor, sumOf } from '../js/games/sumedge-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (lit.join() !== '0,1,2') litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
let poly = [1n];
for (let r = 0; r < 3; r++) { const nx = Array(poly.length + 6).fill(0n); poly.forEach((co, d) => { for (let f = 1; f <= 6; f++) nx[d + f] += co; }); poly = nx; }
const sums = poly.slice(3, 19);
const bySum = {}; for (let id = 0; id < ROLLS; id++) { const sm = sumOf(rollOf(id)); bySum[sm] = (bySum[sm] || 0) + 1; }
const bandOf = (sm) => { const dd = Math.abs(sm - 10.5); return dd >= 6.5 ? 0 : dd >= 4.5 ? 1 : dd >= 2.5 ? 2 : 3; };
const bands = [0n, 0n, 0n, 0n]; sums.forEach((c, k) => { bands[bandOf(k + 3)] += c; });
const mnOk = sums.every((c, k) => c === BigInt(bySum[k + 3])) && bands.every((c, k) => c === BigInt(COUNTS[k])) && sums.every((c, k) => c === sums[15 - k]);
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by distance of the sum (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the coefficients of (x + ... + x^6)^3 and are symmetric about 10.5; all three dice are lit' : 'MISMATCH'})`);
console.log(`Sum Edge return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Sum Edge Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Sum Edge Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Sum Edge Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
