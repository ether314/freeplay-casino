// Exact check of Treasure Dig: for every square the player can dig (9) and every place the treasure can be (9 equally likely), adds up what the dig pays. Every square must return exactly 96.0000% (Boost 102.0000%).
// Independent checks, without the game's distance helper: (1) the hit, near and far places of each square class are counted by hand from the geometry: a corner has 1, 3 and 5 (the touching squares are the two beside
// it and the diagonal), an edge 1, 5 and 3, the center 1, 8 and 0; (2) the pays of each class times those counts add up to 8.64 (9 x 0.96) and, for the Boost, 9.18 (9 x 1.02); (3) the field has 4 corners, 4 edges and
// 1 center. The rule and the pays come from js/games/treasuredig-math.js, the code the game runs.
import { PLACES, CLASSES, PAYS, BOOST_PAYS, classOf, distanceOf, returnFor } from '../js/games/treasuredig-math.js';

const byClass = {}; // class -> [hits, near, far] counted by the game's rule
const backCalm = [], backBoost = [];
for (let cell = 0; cell < 9; cell++) {
  const cls = classOf(cell);
  const counts = [0, 0, 0];
  let calm = 0, boost = 0;
  for (let t = 0; t < PLACES; t++) {
    counts[distanceOf(cell, t)]++;
    calm += returnFor(100, t, cell, PAYS);
    boost += returnFor(100, t, cell, BOOST_PAYS);
  }
  if (byClass[cls] && byClass[cls].join() !== counts.join()) { console.log(`MISMATCH: squares of class ${cls} differ`); process.exit(1); }
  byClass[cls] = counts;
  backCalm.push(calm); backBoost.push(boost);
}
const byHand = { corner: [1, 3, 5], edge: [1, 5, 3], center: [1, 8, 0] };
const handOk = CLASSES.every((c) => byClass[c].join() === byHand[c].join());
const classCount = { corner: 0, edge: 0, center: 0 };
for (let cell = 0; cell < 9; cell++) classCount[classOf(cell)]++;
const sumsOk = CLASSES.every((c) => Math.round(PAYS[c].reduce((s, p, i) => s + p * byHand[c][i], 0) * 100) === 864 && Math.round(BOOST_PAYS[c].reduce((s, p, i) => s + p * byHand[c][i], 0) * 100) === 918);
const okCount = handOk && sumsOk && classCount.corner === 4 && classCount.edge === 4 && classCount.center === 1;
const exact = backCalm.every((b) => b === 9 * 96) && backBoost.every((b) => b === 9 * 102);
console.log(`classes (hit, near, far places): corner ${byClass.corner}, edge ${byClass.edge}, center ${byClass.center} (${okCount ? 'match the geometry counted by hand; 4 corners, 4 edges, 1 center' : 'MISMATCH'})`);
for (let cell = 0; cell < 9; cell++) console.log(`square ${cell + 1} (${classOf(cell)}): return ${(backCalm[cell] / 9).toFixed(4)}%, Boost ${(backBoost[cell] / 9).toFixed(4)}%`);
if (!okCount || !exact) process.exit(1);
