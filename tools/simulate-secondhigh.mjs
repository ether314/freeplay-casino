// Exact check of Second Highest: enumerates all 6^4 = 1,296 rolls of four dice, ranks the faces from the highest down and takes the second, then adds up what each roll pays. Independent checks: (1) the
// number of rolls with a second highest of at most k is k^4 + 4 k^3 (6 - k) (at most one die above k), in BigInt, and the counts are the differences of that tail count; (2) the counts add up to 1,296;
// (3) the lit dice are exactly the dice showing the top face or the second highest face. The rule and the pays come from js/games/secondhigh-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/secondhigh-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const sorted = d.slice().sort((x, y) => y - x); const want = d.map((x, j2) => (x === sorted[0] || x === sorted[1] ? j2 : -1)).filter((j2) => j2 >= 0); if (lit.join() !== want.join() || sorted[1] - 1 !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const tail = (k) => BigInt(k) ** 4n + 4n * BigInt(k) ** 3n * BigInt(6 - k);
const mnOk = [1, 2, 3, 4, 5, 6].every((k, i) => tail(k) - (k > 1 ? tail(k - 1) : 0n) === BigInt(COUNTS[i])) && tail(6) === 1296n;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by second highest (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the tail counts k^4 + 4k^3(6-k); the lit dice are the top two faces' : 'MISMATCH'})`);
console.log(`Second Highest return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Second Highest Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Second Highest Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Second Highest Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
