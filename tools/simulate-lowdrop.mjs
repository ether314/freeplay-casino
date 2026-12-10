// Exact check of Low Card Drop: enumerates all 6^5 = 7,776 rolls of five dice, finds the lowest face and adds up what each roll pays. Independent checks: (1) the counts are (7-k)^5 - (6-k)^5 for a
// lowest face k, in BigInt, without looking at a roll; (2) the number of rolls with every die at least k is (7-k)^5 (a telescoping tail count); (3) the lit dice are exactly the dice that show the lowest
// face (at least one). The rule and the pays come from js/games/lowdrop-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/lowdrop-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (lit.length < 1 || lit.some((i) => d[i] !== Math.min(...d)) || lit.length !== d.filter((x) => x === Math.min(...d)).length) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const mnOk = [1, 2, 3, 4, 5, 6].every((k, i) => BigInt(7 - k) ** 5n - BigInt(6 - k) ** 5n === BigInt(COUNTS[i]));
let tail = 0n; for (let k = 6; k >= 1; k--) { tail += BigInt(COUNTS[k - 1]); if (tail !== BigInt(7 - k) ** 5n) throw new Error('tail count ' + k); }
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by lowest face (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match (7-k)^5 - (6-k)^5 and the tail counts (7-k)^5; the lit dice are the lowest ones' : 'MISMATCH'})`);
console.log(`Low Card Drop return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Low Card Drop Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Low Card Drop Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Low Card Drop Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
