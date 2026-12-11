// Exact check of Lucky Seven Pairs: enumerates all 6^6 = 46,656 rolls of six dice as three pairs, counts the pairs whose two dice add up to 7 or 11 and adds up what each roll pays. Independent checks:
// (1) the counts are C(3,k) x 8^k x 28^(3-k) in BigInt (a pair of dice adds to 7 or 11 in 6 + 2 = 8 of its 36 ways), without looking at a roll; (2) the sum of k x count is exactly 3 x 8 x 36^2 = 31,104
// (each of the three pairs is lucky in 8 of 36 ways, the other two pairs are free); (3) the lit dice are exactly both dice of every lucky pair. The rule and the pays come from js/games/luckypairs-math.js.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/luckypairs-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const m = [0, 1, 2].filter((x) => [7, 11].includes(d[2 * x] + d[2 * x + 1])); const want = m.flatMap((x) => [2 * x, 2 * x + 1]); if (lit.join() !== want.join() || m.length !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const choose = (n, k) => { let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i); return r; };
const mnOk = [0, 1, 2, 3].every((k) => choose(3, k) * 8n ** BigInt(k) * 28n ** BigInt(3 - k) === BigInt(COUNTS[k]))
  && COUNTS.reduce((s2, c, k) => s2 + k * c, 0) === 3 * 8 * 36 * 36;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by lucky pairs (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match C(3,k) x 8^k x 28^(3-k); the sum of k x count is 3 x 8 x 36^2; the lit dice are the lucky pairs' : 'MISMATCH'})`);
console.log(`Lucky Seven Pairs return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Lucky Seven Pairs Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Lucky Seven Pairs Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Lucky Seven Pairs Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
