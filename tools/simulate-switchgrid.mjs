// Exact check of Switch Grid: enumerates all 65,536 press sets used to scramble a dark 4 by 4 grid (each equally likely), finds the shortest solution of each
// scrambled board and adds up what it pays. Also checks the boards: 4,096 distinct ones, each reached by exactly 16 press sets, and the number of boards with each
// fewest-presses count (1, 16, 120, 560, 1387, 1440, 540, 32). The rule and the pays come from js/games/switchgrid-math.js, the code the game runs.
import { PRESS_SETS, BOARDS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, boardAfter, solve, returnFor } from '../js/games/switchgrid-math.js';

const boards = new Map();
let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (let p = 0; p < PRESS_SETS; p++) {
  const b = boardAfter(p);
  boards.set(b, (boards.get(b) || 0) + 1);
  back += returnFor(100, p);
  boostBack += returnFor(100, p, BOOST_PAYS);
  wildBack += returnFor(100, p, WILD_PAYS);
  boostWildBack += returnFor(100, p, BOOST_WILD_PAYS);
}
const byPresses = Array(8).fill(0);
let all16 = true;
for (const [b, times] of boards) { byPresses[solve(b).count]++; if (times !== 16) all16 = false; }
const expected = [1, 16, 120, 560, 1387, 1440, 540, 32];
const ok = boards.size === BOARDS && all16 && byPresses.every((c, i) => c === expected[i]);
console.log(`press sets: ${PRESS_SETS}; distinct boards: ${boards.size}; each reached by 16 press sets: ${all16}; boards by fewest presses 0..7: ${byPresses.join(', ')} ${ok ? '(match)' : '(MISMATCH)'}`);
console.log(`Switch Grid return: ${((back / 100 / PRESS_SETS) * 100).toFixed(4)}%  (exact over all ${PRESS_SETS} press sets, pays ${PAYS.join(', ')})`);
console.log(`Switch Grid Boost return: ${((boostBack / 100 / PRESS_SETS) * 100).toFixed(4)}%  (exact; a dark board pays ${BOOST_PAYS[0]}x)`);
console.log(`Switch Grid Wild return: ${((wildBack / 100 / PRESS_SETS) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Switch Grid Boost Wild return: ${((boostWildBack / 100 / PRESS_SETS) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!ok || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
