// Exact check of Dice Difference: enumerates all 6^2 = 36 rolls of two dice, takes the difference and adds up what each roll pays. Independent checks: (1) the counts are 6 for a difference of 0 and
// 2 x (6 - d) for a difference d above 0, in BigInt, without looking at a roll; (2) the counts add up to 36; (3) the mean difference is exactly 35/18 (the sum of d x count is 70). The rule and the pays
// come from js/games/dicedifference-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/dicedifference-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (lit.join() !== '0,1' || Math.abs(d[0] - d[1]) !== h) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const mnOk = COUNTS.every((c, k) => BigInt(c) === (k === 0 ? 6n : BigInt(2 * (6 - k)))) && COUNTS.reduce((s2, c, k) => s2 + k * c, 0) === 70;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by difference (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match 6 and 2 x (6 - d); the mean difference is exactly 35/18; both dice are lit' : 'MISMATCH'})`);
console.log(`Dice Difference return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Dice Difference Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Dice Difference Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Dice Difference Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
