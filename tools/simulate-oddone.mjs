// Exact check of Odd One Out: enumerates all 6^5 = 7,776 rolls of five dice, counts the odd ones (faces that show on exactly one die) and adds up what each roll pays. Independent checks: (1) the multinomial
// pattern counts: (5) 6, (4,1) 150, (3,2) 300, (3,1,1) 1,200, (2,2,1) 1,800, (2,1,1,1) 3,600, (1,1,1,1,1) 720, in exact BigInt, which map to odd ones 0, 1, 0, 2, 1, 3, 5 (none: 306 = 6 + 300; one: 1,950 =
// 150 + 1,800; two: 1,200; three: 3,600; five: 720); (2) exactly four odd ones never happens; (3) the lit dice are exactly the odd ones (all five when there is none). The rule and the pays come from
// js/games/oddone-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, oddCount, rollOf, scoringAt, returnFor } from '../js/games/oddone-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (oddCount(d) === 4 || h < 0 || (oddCount(d) === 0 ? lit.length !== 5 : lit.length !== oddCount(d) || lit.some((i) => d.filter((x) => x === d[i]).length !== 1))) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const pattern = (cs) => { const mult = {}; cs.forEach((c) => { mult[c] = (mult[c] || 0) + 1; }); return (fact(5) / cs.reduce((a, c) => a * fact(c), 1n)) * (fact(6) / (fact(6 - cs.length) * Object.values(mult).reduce((a, m) => a * fact(m), 1n))); };
const mnOk = pattern([5]) + pattern([3, 2]) === 306n && pattern([4, 1]) + pattern([2, 2, 1]) === 1950n && pattern([3, 1, 1]) === 1200n && pattern([2, 1, 1, 1]) === 3600n && pattern([1, 1, 1, 1, 1]) === 720n;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by odd ones (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the multinomial counts; four odd ones never happens; the lit dice are the odd ones' : 'MISMATCH'})`);
console.log(`Odd One Out return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Odd One Out Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Odd One Out Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Odd One Out Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
