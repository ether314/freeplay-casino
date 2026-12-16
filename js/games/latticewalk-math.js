// Lattice Walk: a walker starts in the top-left cell of a 6 by 6 grid and takes up to ten steps, each one right or down, decided by ten coin flips (2^10 = 1,024 equally likely flip strings; bit i of the
// number is flip i, 1 for down). It stops as soon as it reaches the bottom row or the last column, and the cell where it stops is its exit. An exit k cells from the start corner along either edge pays:
// k = 0 (the straight run along an edge, 64 flip strings), 1 (160), 2 (240), 3 (280) or 4 (280, beside the far corner); the far corner itself is unreachable. The counts are
// 2 x C(4+k,k) x 2^(5-k) ... see tools/simulate-latticewalk.mjs. Pays are multiples of the stake (stake back inside), exact over all strings. Pure functions only.
export const N = 6;
export const FLIPS = 10;
export const ROLLS = 1024;
/** The bands, in the order of COUNTS and the pay tables: the exit's distance k along its edge, 0 to 4. */
export const HANDS = ['Along the edge', 'One in', 'Two in', 'Three in', 'Beside the corner'];
/** Flip strings by exit distance, counted in tools/simulate-latticewalk.mjs. */
export const COUNTS = [64, 160, 240, 280, 280];
/** 96.0000%: 64 x 5.11 + 160 x 1.6 + 240 x 0.85 + 280 x 0.35 + 280 x 0.35 = 983.04 = 0.96 x 1,024. */
export const PAYS = [5.11, 1.6, 0.85, 0.35, 0.35];
/** 102.0000%: 0.01 more along the edge, 0.02 more one in and 0.24 more two in (0.64 + 3.2 + 57.6 = 61.44 more). */
export const BOOST_PAYS = [5.12, 1.62, 1.09, 0.35, 0.35];
/** Wild, 96.0000%: an exit beside the corner (560 strings in 1,024) pays nothing. */
export const WILD_PAYS = [5.11, 1.7, 0.9, 0.6, 0];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [5.12, 1.72, 1.14, 0.6, 0];

/** The cells of the walk for a flip number n (0 to 1,023): an array of [row, column], from the start to the exit. */
export function walkOf(n) {
  const cells = [[0, 0]];
  let r = 0, c = 0;
  for (let i = 0; i < FLIPS && r < N - 1 && c < N - 1; i++) {
    if ((n >> i) & 1) r++; else c++;
    cells.push([r, c]);
  }
  return cells;
}
export const exitOf = (n) => { const w = walkOf(n); return w[w.length - 1]; };
/** The band of a walk: the exit's distance along its edge (a bottom-row exit (5, c) is c, a last-column exit (r, 5) is r). */
export const handOf = (n) => { const [r, c] = exitOf(n); return r === N - 1 ? c : r; };
/** The cell index (row x 6 + column) of the exit, to light. */
export const scoringAt = (n) => { const [r, c] = exitOf(n); return [r * N + c]; };
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(n)]);
