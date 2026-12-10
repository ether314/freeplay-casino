// Exact check of Tug of War: enumerates all 6^8 = 1,679,616 sets of rolls (Red and Blue each roll one die in four rounds), moves the flag by the difference each round, and adds up what the flag's
// distance from the middle pays. Independent checks: (1) a convolution: a round's move d = red - blue happens in 6 - |d| ways (-5 to 5); four rounds are the fourth power of that distribution by exact
// polynomial multiplication in BigInt, giving the count of each final place without looking at any set; (2) the final places are symmetric about 0 (Red and Blue swap); (3) the sum of the
// squares of the final places is 1,679,616 x 4 x 35/6 = 39,191,040 (each round's move has variance 35/6); (4) the eleven band counts add up to 6^8. The rule and the pays come from
// js/games/tugofwar-math.js, the code the game runs.
import { ROUNDS, SETS, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, rollsOf, pull, bandOf, returnFor } from '../js/games/tugofwar-math.js';

const count = Array(BANDS.length).fill(0);
const byEnd = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, squares = 0;
for (let id = 0; id < SETS; id++) {
  n++;
  const e = pull(rollsOf(id)).end;
  byEnd[e] = (byEnd[e] || 0) + 1;
  count[bandOf(e)]++;
  squares += e * e;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// convolution, offset by 20
let poly = new Array(41).fill(0n); poly[20] = 1n;
for (let r = 0; r < ROUNDS; r++) { const nx = new Array(41).fill(0n); poly.forEach((v, k) => { if (v) for (let d = -5; d <= 5; d++) nx[k + d] += v * BigInt(6 - Math.abs(d)); }); poly = nx; }
const convOk = poly.every((v, k) => Number(v) === (byEnd[k - 20] || 0));
const symOk = Object.entries(byEnd).every(([e, c]) => byEnd[-e] === c);
const varOk = squares === SETS * ROUNDS * 35 / 6;
const okCount = n === SETS && count.every((c, i) => c === COUNTS[i]) && convOk && symOk && varOk && count.reduce((a, b) => a + b) === SETS;
console.log(`sets: ${n}; by distance of the flag from the middle (${BANDS.length} bands): ${count.join(', ')} (${okCount ? 'match the convolution for every final place; symmetric; the sum of squares is 4 x 35/6 per set' : 'MISMATCH'})`);
console.log(`Tug of War return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} sets; pays ${PAYS.join(', ')})`);
console.log(`Tug of War Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Tug of War Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tug of War Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== SETS * 96 || boostBack !== SETS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
