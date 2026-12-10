// Exact check of Weighing Scale: enumerates all 2^10 = 1,024 placements of the weights 1 to 10 on two pans and adds up what the band of the tip (the difference of the pans) pays. Independent
// checks: (1) the generating function: the number of placements with tip t is the coefficient of x^t (or x^-t) in the product over i = 1..10 of (x^i + x^-i), computed by polynomial multiplication
// in exact BigInt and folded to absolute values, which must match the enumeration tip by tip (80, 78, 78, 76, 72, ... for tips 1, 3, 5, 7, 9, ...); (2) the tip is always odd, since 1 + ... + 10 =
// 55 is odd; (3) the placements are paired by swapping the pans, so every tip has an even count; (4) the eight band counts are 236, 218, 186, 146, 104, 84, 36, 14. The rule and the pays
// come from js/games/weighingscale-math.js, the code the game runs.
import { WEIGHTS, PLACEMENTS, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, weighOf, bandOf, returnFor } from '../js/games/weighingscale-math.js';

const byTip = new Array(56).fill(0);
const count = Array(BANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, oddOk = true;
for (let id = 0; id < PLACEMENTS; id++) {
  n++;
  const w = weighOf(id);
  byTip[w.tip]++;
  count[bandOf(w.tip)]++;
  if (w.tip % 2 === 0 || w.left + w.right !== 55) oddOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// generating function, offset by 55
let poly = new Array(111).fill(0n); poly[55] = 1n;
for (let i = 1; i <= WEIGHTS; i++) { const nx = new Array(111).fill(0n); poly.forEach((v, k) => { if (v) { nx[k + i] += v; nx[k - i] += v; } }); poly = nx; }
const gfByTip = new Array(56).fill(0n);
poly.forEach((v, k) => { gfByTip[Math.abs(k - 55)] += v; });
// fold: poly has both +t and -t, so the folded value counts each placement once per sign: halve for t > 0
const gfOk = gfByTip.every((v, t) => (t === 0 ? v === 0n : Number(v) === byTip[t]));
const evenOk = byTip.every((c) => c % 2 === 0);
const okCount = n === PLACEMENTS && count.every((c, i) => c === COUNTS[i]) && gfOk && oddOk && evenOk && count.reduce((a, b) => a + b) === PLACEMENTS;
console.log(`placements: ${n}; by band ${BANDS.join(' | ')}: ${count.join(', ')} (${okCount ? 'match the generating function tip by tip; the tip is always odd; swapping the pans pairs the placements' : 'MISMATCH'})`);
console.log(`Weighing Scale return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} placements; pays ${PAYS.join(', ')})`);
console.log(`Weighing Scale Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Weighing Scale Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Weighing Scale Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== PLACEMENTS * 96 || boostBack !== PLACEMENTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
