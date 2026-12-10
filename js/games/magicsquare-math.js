// Magic Square: the numbers 1 to 9 are dealt at random onto a three by three board, one on each cell (all 9! = 362,880 arrangements equally likely). The board has eight lines of three
// cells: three rows, three columns and two diagonals. A line is magic when its three numbers add up to 15. The number of magic lines, 0 to 8, pays: eight is a true magic square, one of
// only 8 arrangements (a single square and its rotations and reflections), and the lines add up to 276,480 over all arrangements. Arrangements by magic lines 0..8: 168,768, 131,040,
// 48,960, 10,240, 2,824, 832, 176, 32, 8. The pay is a multiple of the stake (stake back inside it). Exact over all 362,880 arrangements (tools/simulate-magicsquare.mjs). Pure
// functions only, so the simulator runs the same code as the game.
export const CELLS = 9;
export const ARRANGEMENTS = 362880;
export const LINES = 8;
export const TARGET = 15;

/** Arrangements by number of magic lines 0..8 (counted in tools/simulate-magicsquare.mjs). */
export const COUNTS = [168768, 131040, 48960, 10240, 2824, 832, 176, 32, 8];
/** Pay (a multiple of the stake) by number of magic lines 0..8. 96.0000%: 348,364.8 = 0.96 x 362,880 over the nine counts. */
export const PAYS = [0.2, 0.6, 1.5, 4, 10, 30, 100, 500, 4348.4];
/** The Boost: a true magic square (8 lines) pays 7,070, for a 102.0000% return (8 x 2,721.6 = 21,772.8 more). */
export const BOOST_PAYS = [0.2, 0.6, 1.5, 4, 10, 30, 100, 500, 7070];
/** The Wild table: the same 96% return, but none of the lines magic (168,768 arrangements in 362,880) pays nothing and the money moves to the other counts. */
export const WILD_PAYS = [0, 0.3, 1, 5, 15, 40, 150, 800, 10156.6];
/** The Boost's Wild table: the same +2,721.6 on a true magic square, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0.3, 1, 5, 15, 40, 150, 800, 12878.2];

/** The eight lines as names and the three cells (0 to 8, row by row) each covers. */
export const LINE_CELLS = { r0: [0, 1, 2], r1: [3, 4, 5], r2: [6, 7, 8], c0: [0, 3, 6], c1: [1, 4, 7], c2: [2, 5, 8], d0: [0, 4, 8], d1: [2, 4, 6] };
export const LINE_NAMES = Object.keys(LINE_CELLS);

/** The names of the magic lines of an arrangement (an array of the numbers 1 to 9, cell 0 first). */
export const magicLines = (grid) => LINE_NAMES.filter((n) => LINE_CELLS[n].reduce((s, i) => s + grid[i], 0) === TARGET);

export const countFor = (grid) => magicLines(grid).length;

/** Units returned for a stake in units (whole ₿) and an arrangement. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * pays[countFor(grid)]);

/** Every arrangement of the numbers 1 to 9, as arrays. */
export function* allArrangements() {
  const a = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function* go(k) {
    if (k === a.length) { yield a.slice(); return; }
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      yield* go(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  }
  yield* go(0);
}
