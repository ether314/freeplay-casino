// Exact check of Hailstone: enumerates all 63 equally likely starting numbers (1 to 63), follows the hailstone rule (halve an even number, triple an odd one and add 1) to 1,
// counts the steps and adds up what each band pays. The step count is also found a second way, by memoized recursion (steps(n) = 1 + steps(next(n))), and checked against a few known
// values (27 takes 111 steps, 1 takes 0, 6 takes 8). The rule and the pays come from js/games/hailstone-math.js.
import { OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, stepsFor, bandOf, next, returnFor } from '../js/games/hailstone-math.js';

const memo = new Map([[1, 0]]);
const stepsMemo = (n) => { if (!memo.has(n)) memo.set(n, 1 + stepsMemo(next(n))); return memo.get(n); };

const count = Array(BAND_LABELS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0, most = 0;
for (const s of allOutcomes()) {
  n++;
  const steps = stepsFor(s);
  if (steps !== stepsMemo(s)) bad++;
  most = Math.max(most, steps);
  count[bandOf(steps)]++;
  back += returnFor(100, s);
  boostBack += returnFor(100, s, BOOST_PAYS);
  wildBack += returnFor(100, s, WILD_PAYS);
  boostWildBack += returnFor(100, s, BOOST_WILD_PAYS);
}
const known = stepsFor(27) === 111 && stepsFor(1) === 0 && stepsFor(6) === 8 && stepsFor(7) === 16;
console.log(`start numbers: ${n}; by band of steps (${BAND_LABELS.join(', ')}): ${count.join(', ')}; most steps ${most}; pays ${PAYS.join(', ')}`);
console.log(`loop and memoized recursion agree on every number, known values hold (27 takes 111): ${bad === 0 && known ? 'yes' : 'NO'}`);
console.log(`Hailstone return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} start numbers)`);
console.log(`Hailstone Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; 31 to 60 steps pay ${BOOST_PAYS[3]}x, 61 or more ${BOOST_PAYS[4]}x)`);
console.log(`Hailstone Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Hailstone Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad || !known) process.exit(1);
