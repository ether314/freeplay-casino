// Exact check of Ring Echo: the pointer lands on each of the 12 segments with equal chance; adds up what each stop pays.
// The values and the rule come from js/games/ringecho-math.js, the code the game runs.
import { SEGMENTS, VALUES, BOOST_VALUES, WILD_VALUES, BOOST_WILD_VALUES, multipleAt, returnFor } from '../js/games/ringecho-math.js';

let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
const rows = [];
for (let i = 0; i < SEGMENTS; i++) {
  back += returnFor(100, i);
  boostBack += returnFor(100, i, BOOST_VALUES);
  wildBack += returnFor(100, i, WILD_VALUES);
  boostWildBack += returnFor(100, i, BOOST_WILD_VALUES);
  rows.push(`${i}: ${multipleAt(i).toFixed(2)}x`);
}
console.log(`stops (pay as a multiple of the stake): ${rows.join(', ')}`);
console.log(`Ring Echo return: ${((back / 100 / SEGMENTS) * 100).toFixed(4)}%  (exact over ${SEGMENTS} stops; values add to ${VALUES.reduce((a, b) => a + b, 0).toFixed(2)})`);
console.log(`Ring Echo Boost return: ${((boostBack / 100 / SEGMENTS) * 100).toFixed(4)}%  (exact; values add to ${BOOST_VALUES.reduce((a, b) => a + b, 0).toFixed(2)})`);
// the Wild rings: different segments, the same sum of values (the return is the sum / 6), so the same return
const sum = (a) => a.reduce((x, y) => x + y, 0).toFixed(2);
console.log(`Ring Echo Wild return: ${((wildBack / 100 / SEGMENTS) * 100).toFixed(4)}%  (exact; values add to ${sum(WILD_VALUES)}; ${WILD_VALUES.map((_, i) => multipleAt(i, WILD_VALUES)).filter((m) => m === 0).length} of 12 stops pay nothing)`);
console.log(`Ring Echo Boost Wild return: ${((boostWildBack / 100 / SEGMENTS) * 100).toFixed(4)}%  (exact; values add to ${sum(BOOST_WILD_VALUES)})`);
if (wildBack !== back || boostWildBack !== boostBack) { console.log('FAIL: a Wild ring does not return what its Calm ring does'); process.exit(1); }
