// Exact check of Dice Hands: enumerates all 6^5 = 7,776 rolls of five dice, ranks each (five of a kind, four of a kind, full house, straight, three of a kind, two pairs, one pair, nothing), and adds up what the
// hand pays. Independent checks: (1) the multinomial counts: the rolls with a given pattern of face counts (5), (4,1), (3,2), (3,1,1), (2,2,1), (2,1,1,1), (1,1,1,1,1) number
// 5!/(prod of counts!) x (the ways to give those counts to different faces: 6!/((6 - parts)! x prod of the multiplicities!)), in exact BigInt: 6, 150, 300, 1,200, 1,800, 3,600, 720; the 720 all-different
// rolls split into 240 straights (2 runs x 5! orders) and 480 nothing; (2) the hand ranking is a partition of the 7,776 rolls; (3) every roll counted under its hand has the cards the scoring dice
// claim (the lit dice are the matching ones). The rule and the pays come from js/games/dicehands-math.js, the code the game runs.
import { DICE, ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/dicehands-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if ((h === 7) !== (lit.length === 0) || (h === 3 && lit.length !== 5) || (h <= 6 && h !== 3 && lit.some((i) => d.filter((x) => x === d[i]).length < 2))) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const pattern = (cs) => { const mult = {}; cs.forEach((c) => { mult[c] = (mult[c] || 0) + 1; }); return (fact(5) / cs.reduce((a, c) => a * fact(c), 1n)) * (fact(6) / (fact(6 - cs.length) * Object.values(mult).reduce((a, m) => a * fact(m), 1n))); };
const mnOk = pattern([5]) === 6n && pattern([4, 1]) === 150n && pattern([3, 2]) === 300n && pattern([3, 1, 1]) === 1200n && pattern([2, 2, 1]) === 1800n && pattern([2, 1, 1, 1]) === 3600n && pattern([1, 1, 1, 1, 1]) === 720n
  && count[3] + count[7] === 720 && count[3] === 2 * 120;
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by hand (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the multinomial counts; the 720 all-different rolls are 240 straights and 480 nothing; the lit dice are the matching ones' : 'MISMATCH'})`);
console.log(`Dice Hands return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Dice Hands Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Dice Hands Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Dice Hands Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
