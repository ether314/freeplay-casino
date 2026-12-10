// Latin Check: a three by three grid, each of the nine cells holding one of three symbols (digits 1, 2, 3) drawn on its own (3^9 = 19,683 equally likely grids). A row or a
// column is complete when its three cells hold all three symbols, each once. The grid has three rows and three columns, six lines in all, and the number of complete lines,
// 0 to 6, pays: five complete lines is impossible (if five lines are complete the sixth must be too), and six complete lines is a Latin square, one of just 12 grids.
// Grids by complete lines 0..6: 4,413, 7,236, 5,724, 1,704, 594, 0, 12. The pay is a multiple of the stake (stake back inside it). Exact over all 19,683 grids
// (tools/simulate-latincheck.mjs). Pure functions only, so the simulator runs the same code as the game.
export const SIZE = 3;
export const CELLS = 9;
export const GRIDS = 19683;
export const LINES = 6;

/** Grids by number of complete lines 0..6 (counted in tools/simulate-latincheck.mjs; 5 is impossible). */
export const COUNTS = [4413, 7236, 5724, 1704, 594, 0, 12];
/** Pay (a multiple of the stake) by number of complete lines 0..6 (index 5 is unused). 96.0000%: 4,413 x 0.2 + 7,236 x 0.5 + 5,724 x 1 + 1,704 x 2.5 + 594 x 6 + 12 x 70.59 = 18,895.68 = 0.96 x 19,683. */
export const PAYS = [0.2, 0.5, 1, 2.5, 6, 0, 70.59];
/** The Boost: 4 and 6 complete lines pay 6.11 and 163.56, for a 102.0000% return (594 x 0.11 + 12 x 92.97 = 1,180.98 more). */
export const BOOST_PAYS = [0.2, 0.5, 1, 2.5, 6.11, 0, 163.56];
/** The Wild table: the same 96% return, but none or one complete line (11,649 grids in 19,683) pays nothing and the money moves to the other counts. */
export const WILD_PAYS = [0, 0, 1, 3, 8, 0, 275.64];
/** The Boost's Wild table: the same +0.11 and +92.97, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 1, 3, 8.11, 0, 368.61];

export const LINE_NAMES = ['r0', 'r1', 'r2', 'c0', 'c1', 'c2'];

/** The complete lines of a grid (an array of nine symbols 0 to 2, row by row): the names 'r0' to 'r2' (rows) and 'c0' to 'c2' (columns). */
export function completeLines(grid) {
  const all3 = (a, b, c) => a !== b && b !== c && a !== c;
  const out = [];
  for (let r = 0; r < 3; r++) if (all3(grid[3 * r], grid[3 * r + 1], grid[3 * r + 2])) out.push('r' + r);
  for (let c = 0; c < 3; c++) if (all3(grid[c], grid[c + 3], grid[c + 6])) out.push('c' + c);
  return out;
}

export const countFor = (grid) => completeLines(grid).length;

/** Units returned for a stake in units (whole ₿) and a grid. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * pays[countFor(grid)]);

/** Every grid, as arrays of nine symbols (cell 0 first). */
export function* allGrids() {
  for (let n = 0; n < GRIDS; n++) {
    const g = [];
    let m = n;
    for (let i = 0; i < CELLS; i++) { g.push(m % 3); m = Math.floor(m / 3); }
    yield g;
  }
}
