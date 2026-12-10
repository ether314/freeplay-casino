// Exact check of Magic Square: enumerates all 9! = 362,880 arrangements of the numbers 1 to 9 on a three by three board and adds up what the number of lines (three rows, three columns,
// two diagonals) that add to 15 pays. Independent checks: (1) the lines are counted again a second way: there are exactly eight sets of three different numbers from 1 to 9 that add to 15
// (1 5 9, 1 6 8, 2 4 9, 2 5 8, 2 6 7, 3 4 8, 3 5 7, 4 5 6), and a line is magic exactly when its set of numbers is one of them; (2) the number of arrangements with all 8 lines magic is 8 (the
// magic square of order 3 and its 4 rotations and 2 x reflections); (3) by linearity of expectation the magic lines over all arrangements add up to 8 lines x (8 sets x 3! / (9 x 8 x 7) of
// the ordered triples) x 9! = 276,480; (4) the center cell of every magic square is 5. The rule and the pays come from js/games/magicsquare-math.js, the code the game runs.
import { ARRANGEMENTS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, LINE_CELLS, LINE_NAMES, allArrangements, magicLines, countFor, returnFor } from '../js/games/magicsquare-math.js';

const TRIPLES = new Set(['1,5,9', '1,6,8', '2,4,9', '2,5,8', '2,6,7', '3,4,8', '3,5,7', '4,5,6']);
const count = Array(9).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, setOk = true, lineSum = 0, centerOk = true;
for (const g of allArrangements()) {
  n++;
  const k = countFor(g);
  const second = LINE_NAMES.filter((name) => TRIPLES.has(LINE_CELLS[name].map((i) => g[i]).sort((a, b) => a - b).join())).length;
  if (second !== k || magicLines(g).length !== k) setOk = false;
  if (k === 8 && g[4] !== 5) centerOk = false;
  count[k]++;
  lineSum += k;
  back += returnFor(100, g);
  boostBack += returnFor(100, g, BOOST_PAYS);
  wildBack += returnFor(100, g, WILD_PAYS);
  boostWildBack += returnFor(100, g, BOOST_WILD_PAYS);
}
const expectedLineSum = (8 * 8 * 6 * ARRANGEMENTS) / 504;
const okCount = n === ARRANGEMENTS && count.every((c, i) => c === COUNTS[i]) && count[8] === 8 && lineSum === expectedLineSum && centerOk;
console.log(`arrangements: ${n}; by magic lines 0..8: ${count.join(', ')} (${okCount ? 'match: 8 magic squares, all with 5 in the middle, and the lines add up to ' + lineSum : 'MISMATCH'}); the two ways of counting lines agree: ${setOk ? 'yes' : 'NO'}`);
console.log(`Magic Square return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} arrangements; pays ${PAYS.join(', ')})`);
console.log(`Magic Square Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Magic Square Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Magic Square Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !setOk || back !== 34836480 || boostBack !== 37013760 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
