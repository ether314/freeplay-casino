// Exact check of Code Breaker: enumerates all 64 x 64 = 4,096 pairs of a secret code and a guess (three pegs, four colors) and adds up what the outcome, the number of black and white
// marks, pays. Independent checks: (1) the marks are computed again by the classic formula: blacks = pegs that match in place, and blacks + whites = the sum over colors of the smaller of
// the color's count in the secret and in the guess; (2) scoring is symmetric (swapping secret and guess gives the same marks); (3) only nine of the sixteen mark pairs occur, in particular
// never two blacks and one white; (4) the outcomes are 420, 720, 540, 48, 1,008, 576, 144, 576, 64. The rule and the pays come from js/games/codebreaker-math.js, the code the game runs.
import { PAIRS, COUNTS, OUTCOMES, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allPairs, score, outcomeOf, returnFor } from '../js/games/codebreaker-math.js';

const formula = (s, g) => {
  const black = s.filter((x, i) => x === g[i]).length;
  let total = 0;
  for (let c = 0; c < 4; c++) total += Math.min(s.filter((x) => x === c).length, g.filter((x) => x === c).length);
  return { black, white: total - black };
};
const count = Array(OUTCOMES.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, formulaOk = true, symOk = true, seen = new Set();
for (const [s, g] of allPairs()) {
  n++;
  const sc = score(s, g);
  const f = formula(s, g);
  if (sc.black !== f.black || sc.white !== f.white) formulaOk = false;
  const back2 = score(g, s);
  if (back2.black !== sc.black || back2.white !== sc.white) symOk = false;
  seen.add(`${sc.black}/${sc.white}`);
  const o = outcomeOf(sc);
  count[o]++;
  back += returnFor(100, s, g);
  boostBack += returnFor(100, s, g, BOOST_PAYS);
  wildBack += returnFor(100, s, g, WILD_PAYS);
  boostWildBack += returnFor(100, s, g, BOOST_WILD_PAYS);
}
const okCount = n === PAIRS && count.every((c, i) => c === COUNTS[i]) && seen.size === 9 && !seen.has('2/1') && [...seen].every((k) => OUTCOMES.some(([b, w]) => `${b}/${w}` === k));
console.log(`pairs: ${n}; by outcome (blacks/whites ${OUTCOMES.map(([b, w]) => b + '/' + w).join(' ')}): ${count.join(', ')} (${okCount ? 'match, nine outcomes, never 2/1' : 'MISMATCH'}); the classic formula agrees: ${formulaOk ? 'yes' : 'NO'}; scoring is symmetric: ${symOk ? 'yes' : 'NO'}`);
console.log(`Code Breaker return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} pairs; pays ${PAYS.join(', ')})`);
console.log(`Code Breaker Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Code Breaker Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Code Breaker Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !formulaOk || !symOk || back !== 393216 || boostBack !== 417792 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
