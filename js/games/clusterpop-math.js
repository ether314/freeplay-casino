// Cluster Pop: a 3 by 3 grid of gems in four colours, each cell drawn independently. A cluster is a group of 2 or more
// same-colour gems touching along a side (not corners). Every cluster pays by its size, as a multiple of the stake (stake back
// included), and all clusters on the grid add up. Lone gems pay nothing. The grid has 4^9 = 262,144 equally likely outcomes, and the
// return is the exact average over all of them (tools/simulate-clusterpop.mjs): 96.0000%.
// Pure functions only, so the simulator runs the same code as the game.
export const SIZE = 3;
export const CELLS = SIZE * SIZE;
export const COLORS = 4;
export const GRIDS = COLORS ** CELLS;

/** Pay (a multiple of the stake) for a cluster of this size. Size 9 is the whole grid in one colour, 1 grid in 65,536. */
export const PAYS = { 2: 0.1, 3: 0.4, 4: 1, 5: 2.5, 6: 6, 7: 20, 8: 100, 9: 4302.06 };

/** Of the 262,144 grids, how many hold at least one cluster of this size or bigger (checked by enumeration in tools/simulate-clusterpop.mjs). */
export const GRIDS_WITH_AT_LEAST = { 2: 252532, 3: 166804, 4: 71620, 5: 24628, 6: 6592, 7: 1264, 8: 112, 9: 4 };

/** The pays for each colour count (3, 4 or 5 colours): `pays` for the 96% game, `boost` for the 102% Boost. The whole-grid pay (size 9) is solved so each set
 * returns exactly 96.0000% or 102.0000% over all its 3^9, 4^9 or 5^9 grids (tools/simulate-clusterpop.mjs); `withAtLeast` counts the grids with a cluster
 * of at least that size, also checked by enumeration there. */
export const SETS = {
  3: { colors: 3, pays: { 2: 0.05, 3: 0.2, 4: 0.5, 5: 1, 6: 2.5, 7: 8, 8: 40, 9: 703.36 }, boost: { 2: 0.05, 3: 0.2, 4: 0.5, 5: 1, 6: 2.5, 7: 8, 8: 40, 9: 1097.02 },
    withAtLeast: { 2: 19437, 3: 16257, 4: 9633, 5: 4473, 6: 1641, 7: 441, 8: 57, 9: 3 } },
  4: { colors: 4, pays: { 2: 0.1, 3: 0.4, 4: 1, 5: 2.5, 6: 6, 7: 20, 8: 100, 9: 4302.06 }, boost: { 2: 0.1, 3: 0.4, 4: 1, 5: 2.5, 6: 6, 7: 20, 8: 100, 9: 8234.22 },
    withAtLeast: { 2: 252532, 3: 166804, 4: 71620, 5: 24628, 6: 6592, 7: 1264, 8: 112, 9: 4 } },
  5: { colors: 5, pays: { 2: 0.1, 3: 0.4, 4: 1.5, 5: 4, 6: 12, 7: 50, 8: 600, 9: 64811.2 }, boost: { 2: 0.1, 3: 0.4, 4: 1.5, 5: 4, 6: 12, 7: 50, 8: 600, 9: 88248.7 },
    withAtLeast: { 2: 1810305, 3: 950905, 4: 319625, 5: 87545, 6: 18425, 7: 2745, 8: 185, 9: 5 } },
};
export const gridCount = (colors) => colors ** CELLS;

/** The Boost pays: the same grid and clusters, the whole-grid pay raised to 8,234.22 for an exact 102.0000% return. */
export const BOOST_PAYS = { ...PAYS, 9: 8234.22 };

const NEIGHBOURS = Array.from({ length: CELLS }, (_, i) => {
  const r = Math.floor(i / SIZE), c = i % SIZE, out = [];
  if (r > 0) out.push(i - SIZE);
  if (r < SIZE - 1) out.push(i + SIZE);
  if (c > 0) out.push(i - 1);
  if (c < SIZE - 1) out.push(i + 1);
  return out;
});

/** The grid number 0..262,143 as an array of nine colours (0..3), cell 0 first. */
export function gridFromNumber(n, colors = COLORS) {
  const g = [];
  for (let i = 0; i < CELLS; i++) { g.push(n % colors); n = Math.floor(n / colors); }
  return g;
}

/** Every cluster of 2 or more as { size, cells }. */
export function clusters(grid) {
  const seen = new Array(CELLS).fill(false);
  const out = [];
  for (let i = 0; i < CELLS; i++) {
    if (seen[i]) continue;
    const cells = [];
    const stack = [i];
    seen[i] = true;
    while (stack.length) {
      const k = stack.pop();
      cells.push(k);
      for (const j of NEIGHBOURS[k]) if (!seen[j] && grid[j] === grid[k]) { seen[j] = true; stack.push(j); }
    }
    if (cells.length >= 2) out.push({ size: cells.length, cells: cells.sort((a, b) => a - b) });
  }
  return out;
}

/** The total multiple of the stake a grid pays. */
export const multipleFor = (grid, pays = PAYS) => clusters(grid).reduce((sum, c) => sum + pays[c.size], 0);

/** Units returned for a stake in units (whole ₿) and a grid. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * multipleFor(grid, pays));
