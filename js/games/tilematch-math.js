// Tile Match: eight tiles, four colors (red, blue, green, gold) in two shapes (circle and square), one tile of each color and shape. Four are drawn at random: C(8,4) = 70 equally likely draws. A tile is a number 0
// to 7: color = n >> 1, shape = n & 1 (0 circle, 1 square). A draw is its bit mask (bit n set when tile n is drawn). The draw pays by its kind: two pairs of a color (6 draws), one color pair with a 3-1 split of shapes (24),
// one color pair with a 2-2 split (24); with no pair the draw holds all four colors: all one shape (2), a 3-1 split (8) or a 2-2 split (6). Pays are
// multiples of the stake (stake back inside), exact over all draws (tools/simulate-tilematch.mjs). Pure functions only.
export const DICE = 4;
export const ROLLS = 256;
export const HANDS_TOTAL = 70;
/** The bands, in the order of COUNTS and the pay tables. */
export const HANDS = ['Two color pairs', 'A color pair, shapes 3-1', 'A color pair, shapes 2-2', 'Four colors, one shape', 'Four colors, shapes 3-1', 'Four colors, shapes 2-2'];
/** Draws by kind, counted in tools/simulate-tilematch.mjs (they add up to 70). */
export const COUNTS = [6, 24, 24, 2, 8, 6];
/** 96.0000%: 6 x 2 + 24 x 0.4 + 24 x 0.5 + 2 x 6.3 + 8 x 1.5 + 6 x 1.5 = 67.2 = 0.96 x 70. */
export const PAYS = [2, 0.4, 0.5, 6.3, 1.5, 1.5];
/** 102.0000%: 2.1 more on four colors of one shape (2 draws x 2.1 = 4.2 more = 0.06 x 70). */
export const BOOST_PAYS = [2, 0.4, 0.5, 8.4, 1.5, 1.5];
/** Wild, 96.0000%: a color pair with a 3-1 split of shapes (24 draws in 70) pays nothing. */
export const WILD_PAYS = [2.2, 0, 0.7, 6, 1.8, 1.8];
/** Boost Wild, 102.0000%: 2.1 more on four colors of one shape. */
export const BOOST_WILD_PAYS = [2.2, 0, 0.7, 8.1, 1.8, 1.8];

export const colorOf = (tile) => tile >> 1;
export const shapeOf = (tile) => tile & 1;
export const COLORS = ['red', 'blue', 'green', 'gold'];
export const SHAPES = ['circle', 'square'];
/** The four tiles of a draw mask, in ascending tile number. */
export const rollOf = (mask) => { const out = []; for (let t = 0; t < 8; t++) if ((mask >> t) & 1) out.push(t); return out; };
const colorCounts = (tiles) => { const n = [0, 0, 0, 0]; for (const t of tiles) n[colorOf(t)]++; return n; };
/** The band of a draw (array of 4 tiles). */
export function handOf(tiles) {
  const pairs = colorCounts(tiles).filter((x) => x === 2).length;
  const squares = tiles.filter((t) => shapeOf(t) === 1).length;
  const split = squares === 0 || squares === 4 ? 'one' : squares === 2 ? '22' : '31';
  if (pairs === 2) return 0;
  if (pairs === 1) return split === '31' ? 1 : 2;
  return split === 'one' ? 3 : split === '31' ? 4 : 5;
}
/** Positions to light: the tiles of a color pair; with no pair, the tiles of the shape that has only one tile, or none for one shape or a 2-2 split. */
export function scoringAt(tiles) {
  const n = colorCounts(tiles);
  if (n.some((x) => x === 2)) return tiles.map((t, i) => (n[colorOf(t)] === 2 ? i : -1)).filter((i) => i >= 0);
  const squares = tiles.filter((t) => shapeOf(t) === 1).length;
  if (squares === 1) return [tiles.findIndex((t) => shapeOf(t) === 1)];
  if (squares === 3) return [tiles.findIndex((t) => shapeOf(t) === 0)];
  return [];
}
export const returnFor = (stake, mask, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(mask))]);
