// Exact check of Dart Aim: for each of the three aims and each of the 12 equally likely wedges, adds up what the dart pays. Every aim must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers:
// (1) the wedges in each ring are counted again below from the wedge number and the ring edges, and must be 6, 4, 2 / 2, 6, 4 / 1, 3, 8 and add up to 12 for every aim; (2) each ring contributes pay x wedges = 3.84 (Boost 4.08),
// an exact hundredth, three rings making 11.52 (12.24) = 0.96 (1.02) x 12; (3) the rings are in order, bull first. The rule and the pays come from js/games/dartaim-math.js, the code the game runs.
import { WEDGES, AIMS, COUNTS, PAYS, BOOST_PAYS, ringOf, returnFor } from '../js/games/dartaim-math.js';

const edges = [[6, 10], [2, 8], [1, 4]]; // wedge n is in the bull below the first edge, the middle ring below the second, else the outer ring
let ok = true;
const rows = [];
for (let aim = 0; aim < AIMS.length; aim++) {
  const own = [0, 0, 0];
  for (let n = 0; n < WEDGES; n++) own[n < edges[aim][0] ? 0 : n < edges[aim][1] ? 1 : 2]++;
  let calm = 0, boost = 0, monotone = true;
  let last = -1;
  for (let n = 0; n < WEDGES; n++) {
    calm += returnFor(100, aim, n, PAYS); boost += returnFor(100, aim, n, BOOST_PAYS);
    if (ringOf(aim, n) < last) monotone = false;
    last = ringOf(aim, n);
  }
  if (own.join() !== COUNTS[aim].join() || own.reduce((a, b) => a + b) !== WEDGES || !monotone) ok = false;
  for (let r = 0; r < 3; r++) if (Math.round(PAYS[aim][r] * own[r] * 100) !== 384 || Math.round(BOOST_PAYS[aim][r] * own[r] * 100) !== 408) ok = false;
  if (calm !== WEDGES * 96 || boost !== WEDGES * 102) ok = false;
  rows.push(`${AIMS[aim]}: wedges ${own.join(', ')}; return ${(calm / 12).toFixed(4)}%, Boost ${(boost / 12).toFixed(4)}% (pays ${PAYS[aim].join(', ')}; Boost ${BOOST_PAYS[aim].join(', ')})`);
}
console.log(`three aims over 12 wedges: ${ok ? 'each ring is worth 3.84 / wedge, each aim returns 96.0000% (Boost 102.0000%)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
