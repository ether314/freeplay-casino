// Exact check of Mirror Dice: enumerates all 6^6 = 46,656 rolls of six dice, counts the mirror matches (die i equal to die 5 - i, for i = 0, 1, 2) and adds up what each roll pays. Independent checks: (1) the
// counts are C(3,k) x 6^k x 30^(3-k) in BigInt (each facing pair matches in 6 of its 36 ways), without looking at a roll; (2) the sum of k x count is exactly 3 x 6^5 = 23,328, since each of the
// three pairs matches in 1 roll in 6 (a mean of 1/2 match per roll); (3) the lit dice are exactly both dice of every matching pair. The rule and the pays come from js/games/mirrordice-math.js.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/mirrordice-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const m = [0, 1, 2].filter((x) => d[x] === d[5 - x]); const want = m.flatMap((x) => [x, 5 - x]).sort((a2, b2) => a2 - b2); if (lit.join() !== want.join() || m.length !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const choose = (n, k) => { let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i); return r; };
const mnOk = [0, 1, 2, 3].every((k) => choose(3, k) * 6n ** BigInt(k) * 30n ** BigInt(3 - k) === BigInt(COUNTS[k]))
  && COUNTS.reduce((s2, c, k) => s2 + k * c, 0) === 3 * 6 ** 5; // mean matches per roll is 3 x 1/6: sum k x count = 3 x 6^5
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by mirror matches (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match C(3,k) x 6^k x 30^(3-k); the mean is exactly 1/2; the lit dice are the matching pairs' : 'MISMATCH'})`);
console.log(`Mirror Dice return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Mirror Dice Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Mirror Dice Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Mirror Dice Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
