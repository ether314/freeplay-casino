// Exact check of Even Odd Split: enumerates all 6^6 = 46,656 rolls of six dice, counts the even faces and adds up what each roll pays. Independent checks: (1) the counts are C(6,k) x 3^6 in BigInt (each
// die is even in 3 of its 6 faces), without looking at a roll; (2) the sum of k x count is exactly 3 x 46,656, a mean of exactly 3 even dice per roll; (3) the counts are symmetric
// (k and 6 - k have the same count); (4) the lit dice are exactly the even dice. The rule and the pays come from js/games/evenoddsplit-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/evenoddsplit-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const want = d.map((x, j2) => (x % 2 === 0 ? j2 : -1)).filter((j2) => j2 >= 0); if (lit.join() !== want.join() || want.length !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const choose = (n, k) => { let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i); return r; };
const mnOk = COUNTS.every((c, k) => choose(6, k) * 3n ** 6n === BigInt(c) && COUNTS[k] === COUNTS[6 - k])
  && COUNTS.reduce((s2, c, k) => s2 + k * c, 0) === 3 * ROLLS;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by even dice (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match C(6,k) x 3^6 and are symmetric; the mean is exactly 3 even dice; the lit dice are the even ones' : 'MISMATCH'})`);
console.log(`Even Odd Split return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Even Odd Split Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Even Odd Split Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Even Odd Split Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
