// Chain Reaction: a row of eight cells, each one of three colors (A, B or C): 3^8 = 6,561 equally likely rows. Every run of three or more equal cells pops. The game pops the leftmost
// such run, the cells on either side close up (so new runs can form: a chain), and repeats until no run of three is left. Order matters (AABBBAAA clears all 8 if the BBB goes first, but only 6 if
// the right AAA goes first), so the rule is fixed: always the leftmost run. The number of cells popped, 0, 3, 4, 5, 6, 7 or 8 (1 and 2 cannot happen), pays: 3,672 / 1,608 / 510 / 156 / 390 /
// 168 / 57 rows. Pays are multiples of the stake (stake back inside), exact over all rows (tools/simulate-chainreact.mjs). Pure functions only, so the simulator runs the same code as the game.
export const CELLS = 8;
export const COLORS = 3;
export const ROWS = 6561;
/** The cleared counts that can happen, in order. */
export const CLEARED = [0, 3, 4, 5, 6, 7, 8];

/** Rows by cells popped 0..8 (1 and 2 never happen), counted in tools/simulate-chainreact.mjs. */
export const COUNTS = [3672, 0, 0, 1608, 510, 156, 390, 168, 57];
/** Pay (a multiple of the stake) by cells popped 0..8. 96.0000%: 3,672 x 0.3 + 1,608 x 0.5 + 510 x 1 + 156 x 1.5 + 390 x 2.5 + 168 x 3.2 + 57 x 37.48 = 6,298.56 = 0.96 x 6,561. */
export const PAYS = [0.3, 0, 0, 0.5, 1, 1.5, 2.5, 3.2, 37.48];
/** The Boost: popping 7 or 8 cells pays 3.46 and 43.62, for a 102.0000% return (168 x 0.26 + 57 x 6.14 = 393.66 more). */
export const BOOST_PAYS = [0.3, 0, 0, 0.5, 1, 1.5, 2.5, 3.46, 43.62];
/** The Wild table: the same 96% return, but popping nothing or just 3 cells (5,280 rows in 6,561) pays nothing and the money moves to the bigger chains. */
export const WILD_PAYS = [0, 0, 0, 0, 1.5, 3, 4, 7.2, 40.28];
/** The Boost's Wild table: the same +0.26 and +6.14 on 7 and 8 cells, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0, 1.5, 3, 4, 7.46, 46.42];

/** Play the row out: an array of steps { start, len, color, before } (the leftmost run of three or more popped each time, `before` the row it was popped from), then the cells left. */
export function collapse(row) {
  let cells = row.slice();
  const steps = [];
  for (;;) {
    let i = 0, hit = -1, len = 0;
    while (i < cells.length) {
      let j = i;
      while (j < cells.length && cells[j] === cells[i]) j++;
      if (j - i >= 3) { hit = i; len = j - i; break; }
      i = j;
    }
    if (hit < 0) break;
    steps.push({ start: hit, len, color: cells[hit], before: cells.slice() });
    cells = cells.slice(0, hit).concat(cells.slice(hit + len));
  }
  return { steps, left: cells, cleared: CELLS - cells.length };
}
export const clearedOf = (row) => collapse(row).cleared;

/** Units returned for a stake in units (whole ₿) and a row. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, row, pays = PAYS) => Math.round(stake * pays[clearedOf(row)]);

/** Every row, as arrays of eight colors 0 to 2. */
export function* allRows() {
  for (let n = 0; n < ROWS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < CELLS; i++) { a.push(m % 3); m = Math.floor(m / 3); }
    yield a;
  }
}
