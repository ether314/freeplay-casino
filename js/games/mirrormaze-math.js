// Mirror Maze: a 3x3 grid in which every cell is empty, a "/" mirror or a "\" mirror, each drawn on its own (all 3^9 = 19,683 layouts equally likely). A beam of light
// enters the left edge of the middle row heading right, travels cell by cell and turns a quarter turn at every mirror, until it leaves the grid. The number of mirrors it
// bounces off, 0 to 11 (a mirror can be hit twice), decides the pay as a multiple of the stake (stake back inside it): a straight shot pays 5x, the common one to three bounces
// pay least and a long, winding path pays most. Exact over all 19,683 layouts (tools/simulate-mirrormaze.mjs). Pure functions only, so the simulator runs the same code as the game.
export const SIZE = 3;
export const CELLS = 9;
export const OUTCOMES = 19683;
export const EMPTY = 0, SLASH = 1, BACKSLASH = 2;

/** The beam's entry: the left edge of the middle row (row 1), heading right. */
export const ENTRY = { row: 1, col: -1, dr: 0, dc: 1 };

/** The bands of bounces: 0, 1, 2, 3, 4, 5, 6 or 7, and 8 or more. */
export const BAND_LABELS = ['0', '1', '2', '3', '4', '5', '6–7', '8+'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [5, 0.2, 0.4, 0.7, 1.5, 2.2, 4.24, 13.2];
/** The Boost: 6 to 7 bounces pay 5.09x and 8 or more pay 15.84x, for a 102% return. */
export const BOOST_PAYS = [5, 0.2, 0.4, 0.7, 1.5, 2.2, 5.09, 15.84];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the long beams. One or two bounces pay nothing; 3 bounces pay 0.5x, 4 pay 2x, 5 pay 4x, 6 to 7 pay 5.56x and 8 or more 21.98x. */
export const WILD_PAYS = [5, 0, 0, 0.5, 2, 4, 5.56, 21.98];
/** The Boost's Wild table: the same 102.0000% return, 6 to 7 bounces 6.41x and 8 or more 24.62x. */
export const BOOST_WILD_PAYS = [5, 0, 0, 0.5, 2, 4, 6.41, 24.62];

/** The direction after a mirror: "/" turns right to up, up to right, left to down, down to left; "\" turns right to down, down to right, left to up, up to left. */
export const turn = (mirror, dr, dc) => (mirror === SLASH ? [-dc, -dr] : [dc, dr]);

/**
 * Follow the beam through a grid (nine cells, row by row). Returns the cells it passes through in order with the mirror it hits there, the number of bounces,
 * and where it leaves: its last row and column (outside the grid) and its final direction.
 */
export function trace(grid, start = ENTRY) {
  let { row, col, dr, dc } = start;
  const visits = [];
  let bounces = 0;
  for (let guard = 0; guard < 200; guard++) {
    row += dr;
    col += dc;
    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return { visits, bounces, exit: { row, col, dr, dc } };
    const m = grid[row * SIZE + col];
    visits.push({ row, col, mirror: m });
    if (m !== EMPTY) { [dr, dc] = turn(m, dr, dc); bounces++; }
  }
  throw new Error('the beam never left the grid');
}

/** The band (0..7) for a number of bounces. */
export const bandOf = (bounces) => (bounces >= 8 ? 7 : bounces >= 6 ? 6 : bounces);

/** Units returned for a stake in units (whole ₿) and a grid. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * pays[bandOf(trace(grid).bounces)]);

/** Every layout of nine cells, each as an array of nine values 0 (empty), 1 ("/") or 2 ("\"). */
export function* allOutcomes() {
  for (let n = 0; n < OUTCOMES; n++) {
    const g = [];
    let x = n;
    for (let i = 0; i < CELLS; i++) { g.push(x % 3); x = Math.floor(x / 3); }
    yield g;
  }
}
