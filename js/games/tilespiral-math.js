// Tile Spiral: the tiles 1 to 9 are shuffled onto a 3x3 board (9! = 362,880 equally likely boards). Reading the board in a spiral, clockwise from the top left corner and inwards (cells 0, 1, 2,
// 5, 8, 7, 6, 3, 4), gives a row of nine numbers. The game counts the ascents, the steps where the next number is bigger than the one before, from 0 to 8. The count pays: 1 / 502 / 14,608 /
// 88,234 / 156,190 / 88,234 / 14,608 / 502 / 1 boards (the Eulerian numbers of 9). Pays are multiples of the stake (stake back inside), exact over all boards (tools/simulate-tilespiral.mjs).
// Pure functions only, so the simulator runs the same code as the game.
export const TILES = 9;
export const BOARDS = 362880;
/** The board cells (0 to 8, row by row) in spiral order. */
export const SPIRAL = [0, 1, 2, 5, 8, 7, 6, 3, 4];

/** Boards by ascents 0..8, counted in tools/simulate-tilespiral.mjs. */
export const COUNTS = [1, 502, 14608, 88234, 156190, 88234, 14608, 502, 1];
/** Pay (a multiple of the stake) by ascents 0..8. 96.0000%: 2 x 6,731.1 + 2 x 502 x 60 + 2 x 14,608 x 2.5 + 2 x 88,234 x 0.7 + 156,190 x 0.5 = 348,364.8 = 0.96 x 362,880. */
export const PAYS = [6731.1, 60, 2.5, 0.7, 0.5, 0.7, 2.5, 60, 6731.1];
/** The Boost: 2 and 6 ascents pay 3x and 0 or 8 ascents pay 10,313.5x, for a 102.0000% return (2 x 14,608 x 0.5 + 2 x 3,582.4 = 21,772.8 more). */
export const BOOST_PAYS = [10313.5, 60, 3, 0.7, 0.5, 0.7, 3, 60, 10313.5];
/** The Wild table: the same 96% return, but 4 ascents (156,190 boards in 362,880) pays nothing and the money moves to the other counts. */
export const WILD_PAYS = [9417.6, 30, 3, 1.2, 0, 1.2, 3, 30, 9417.6];
/** The Boost's Wild table: the same +0.5 on 2 and 6 ascents and +3,582.4 on 0 and 8, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [13000, 30, 3.5, 1.2, 0, 1.2, 3.5, 30, 13000];

/** The numbers in spiral order for a board (an array of 9 tiles, row by row). */
export const spiralOf = (board) => SPIRAL.map((c) => board[c]);
/** The ascents in a row of numbers: the positions i where row[i] < row[i + 1]. */
export const ascentsAt = (row) => row.map((v, i) => (i < row.length - 1 && v < row[i + 1] ? i : -1)).filter((i) => i >= 0);
export const ascentCount = (board) => ascentsAt(spiralOf(board)).length;

/** Units returned for a stake in units (whole ₿) and a board. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, board, pays = PAYS) => Math.round(stake * pays[ascentCount(board)]);

/** Every board, as arrays of the tiles 1 to 9 (Heap's algorithm). */
export function* allBoards() {
  const a = Array.from({ length: TILES }, (_, i) => i + 1);
  const c = new Array(TILES).fill(0);
  yield a.slice();
  let i = 0;
  while (i < TILES) {
    if (c[i] < i) {
      const k = i % 2 ? c[i] : 0;
      [a[k], a[i]] = [a[i], a[k]];
      yield a.slice();
      c[i]++;
      i = 0;
    } else { c[i] = 0; i++; }
  }
}
