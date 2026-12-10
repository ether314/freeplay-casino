// Exact check of Latin Check: enumerates all 3^9 = 19,683 grids of three symbols in nine cells and adds up what the number of complete rows and columns pays. Independent checks:
// (1) the complete lines are counted again a second way, by the set of symbols in each line, on every grid; (2) the number of grids with six complete lines is the number of Latin squares
// of order 3, 12, which is also 3! x 2 (a first row in any of 6 orders, then the second row one of 2 shifts); (3) no grid has exactly five complete lines; (4) by linearity of expectation
// the complete lines over all grids add up to 6 lines x (3!/3^3 = 6/27 of the grids having that line complete) x 19,683 = 26,244. The rule and the pays come from
// js/games/latincheck-math.js, the code the game runs.
import { GRIDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allGrids, completeLines, countFor, returnFor } from '../js/games/latincheck-math.js';

const rows = (g) => [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8]];
const count = Array(7).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, lineSum = 0, setOk = true;
for (const g of allGrids()) {
  n++;
  const k = countFor(g);
  if (rows(g).filter((idx) => new Set(idx.map((i) => g[i])).size === 3).length !== k || completeLines(g).length !== k) setOk = false;
  count[k]++;
  lineSum += k;
  back += returnFor(100, g);
  boostBack += returnFor(100, g, BOOST_PAYS);
  wildBack += returnFor(100, g, WILD_PAYS);
  boostWildBack += returnFor(100, g, BOOST_WILD_PAYS);
}
const okCount = n === GRIDS && count.every((c, i) => c === COUNTS[i]) && count[5] === 0 && count[6] === 12 && count[6] === 6 * 2 && lineSum === (6 * 6 * GRIDS) / 27;
console.log(`grids: ${n}; by complete lines 0..6: ${count.join(', ')} (${okCount ? 'match: none has exactly 5, six is the 12 Latin squares, and the lines add up to 26,244' : 'MISMATCH'}); the two ways of counting lines agree: ${setOk ? 'yes' : 'NO'}`);
console.log(`Latin Check return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} grids; pays ${PAYS.join(', ')})`);
console.log(`Latin Check Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Latin Check Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Latin Check Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !setOk || back !== 1889568 || boostBack !== 2007666 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
