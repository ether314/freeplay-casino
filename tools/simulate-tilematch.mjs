// Exact check of Tile Match: enumerates all C(8,4) = 70 draws of four tiles from eight (four colors, each as a circle and a square) as bit masks with four bits set, sorts each into its kind and adds up what each
// pays. Independent checks, without looking at a draw: (1) two color pairs C(4,2) = 6; (2) one color pair: the paired color (4), two other colors (C(3,2) = 3) and one tile of each (2 x 2) make 4 x 3 x 4 = 48 draws;
// the pair holds one circle and one square, so the shape split is decided by the two single tiles: the same shape (half of them) gives a 3-1 split, different shapes (the other half) a 2-2 split: 24 and 24;
// (3) with no pair the draw holds one tile of each color, 2^4 = 16 draws: all one shape 2, a 3-1 split 2 x C(4,1) = 8, a 2-2 split C(4,2) = 6; (4) the counts add up to 70 = C(8,4); (5) the lit tiles are the color
// pairs, or the odd one out of a 3-1 split, or none. The rule and the pays come from js/games/tilematch-math.js, the code the game runs.
import { HANDS_TOTAL, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor, colorOf, shapeOf } from '../js/games/tilematch-math.js';

const popcount = (m) => { let c = 0; for (let b = 0; b < 8; b++) c += (m >> b) & 1; return c; };
const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let mask = 0; mask < 256; mask++) {
  if (popcount(mask) !== 4) continue;
  n++;
  const tiles = rollOf(mask);
  count[handOf(tiles)]++;
  const lit = scoringAt(tiles);
  const cols = tiles.map(colorOf);
  const pairedIdx = tiles.map((t, i) => (cols.filter((c) => c === cols[i]).length === 2 ? i : -1)).filter((i) => i >= 0);
  const squares = tiles.filter((t) => shapeOf(t) === 1).length;
  let want = pairedIdx;
  if (want.length === 0) want = squares === 1 ? [tiles.findIndex((t) => shapeOf(t) === 1)] : squares === 3 ? [tiles.findIndex((t) => shapeOf(t) === 0)] : [];
  if (lit.join() !== want.join()) litOk = false;
  back += returnFor(100, mask, PAYS);
  boostBack += returnFor(100, mask, BOOST_PAYS);
  wildBack += returnFor(100, mask, WILD_PAYS);
  boostWildBack += returnFor(100, mask, BOOST_WILD_PAYS);
}
const C = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
const byComb = [C(4, 2), (4n * C(3, 2) * 4n) / 2n, (4n * C(3, 2) * 4n) / 2n, 2n, 2n * C(4, 1), C(4, 2)];
const mnOk = byComb.every((w, k) => w === BigInt(COUNTS[k])) && byComb.reduce((a, b) => a + b, 0n) === 70n && C(8, 4) === 70n;
const okCount = n === HANDS_TOTAL && count.every((c, k) => c === COUNTS[k]) && mnOk && litOk;
console.log(`draws: ${n}; by kind (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the combinatorial counts; the lit tiles are the color pairs or the odd one out' : 'MISMATCH'})`);
console.log(`Tile Match return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} draws; pays ${PAYS.join(', ')})`);
console.log(`Tile Match Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Tile Match Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tile Match Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== n * 96 || boostBack !== n * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
