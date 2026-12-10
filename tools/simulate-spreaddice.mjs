// Exact check of Spread Dice: enumerates all 6^4 = 1,296 rolls of four dice, finds the spread (highest face minus lowest) and adds up what each roll pays. Independent checks: (1) the counts agree with
// inclusion-exclusion on the lowest and highest face, in BigInt, without looking at a roll: for a spread s above 0, (6 - s) x ((s+1)^4 - 2 s^4 + (s-1)^4), and 6 for a spread of 0; (2) the counts add up to 1,296;
// (3) the lit dice are exactly the dice showing the lowest or the highest face. The rule and the pays come from js/games/spreaddice-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/spreaddice-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const lo = Math.min(...d), hi = Math.max(...d); const want = d.map((x, j2) => (x === lo || x === hi ? j2 : -1)).filter((j2) => j2 >= 0); if (lit.join() !== want.join() || hi - lo !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const incl = (sp) => (sp === 0 ? 6n : BigInt(6 - sp) * (BigInt(sp + 1) ** 4n - 2n * BigInt(sp) ** 4n + BigInt(sp - 1) ** 4n));
const mnOk = [0, 1, 2, 3, 4, 5].every((k) => incl(k) === BigInt(COUNTS[k])) && [0, 1, 2, 3, 4, 5].reduce((s2, k) => s2 + incl(k), 0n) === 1296n;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by spread (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match inclusion-exclusion on the lowest and highest face; the lit dice are the lowest and highest ones' : 'MISMATCH'})`);
console.log(`Spread Dice return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Spread Dice Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Spread Dice Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Spread Dice Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
