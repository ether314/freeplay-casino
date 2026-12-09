// Cheapest Route: a 3x3 grid of tolls, each cell 1, 2 or 3 and drawn on its own (all 3^9 = 19,683 grids equally likely). A traveler goes from the top-left cell to the
// bottom-right cell, moving only right or down, and pays the toll of every cell on the way, both ends included. There are six routes; the game takes the cheapest one.
// The cost of the cheapest route is 5 to 15, and it pays as a multiple of the stake (stake back inside it): a very cheap route (5) and an expensive-looking grid (13 or
// more) both pay well, the common middle costs pay least. Exact over all 19,683 grids (tools/simulate-cheapestroute.mjs). Pure functions only, so the simulator runs the
// same code as the game.
export const SIZE = 3;
export const CELLS = 9;
export const OUTCOMES = 19683;

/** The six routes from cell 0 (top left) to cell 8 (bottom right), right or down only, as cell indexes. */
export const ROUTES = [
  [0, 1, 2, 5, 8],
  [0, 1, 4, 5, 8],
  [0, 1, 4, 7, 8],
  [0, 3, 4, 5, 8],
  [0, 3, 4, 7, 8],
  [0, 3, 6, 7, 8],
];

/** The nine bands of cheapest cost: 5, 6, 7, 8, 9, 10, 11, 12, and 13 or more. */
export const BAND_LABELS = ['5', '6', '7', '8', '9', '10', '11', '12', '13+'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [12, 3, 0.9, 0.4, 0.2, 0.3, 0.8, 3.02, 6.32];
/** The Boost: costs 12 and 13 or more pay 4.34x and 8.06x, for a 102% return. */
export const BOOST_PAYS = [12, 3, 0.9, 0.4, 0.2, 0.3, 0.8, 4.34, 8.06];

/** The cost of one route over a grid of nine tolls. */
export const routeCost = (grid, route) => route.reduce((sum, i) => sum + grid[i], 0);

/** The index (0..5) of the cheapest route; the first one wins a tie. */
export function cheapestRoute(grid) {
  let best = 0, bestCost = Infinity;
  ROUTES.forEach((r, k) => { const c = routeCost(grid, r); if (c < bestCost) { bestCost = c; best = k; } });
  return best;
}

/** The cost of the cheapest route, 5 to 15. */
export const cheapestCost = (grid) => Math.min(...ROUTES.map((r) => routeCost(grid, r)));

/** The band (0..8) for a cheapest cost. */
export const bandOf = (cost) => (cost >= 13 ? 8 : cost - 5);

/** Units returned for a stake in units (whole ₿) and a grid. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * pays[bandOf(cheapestCost(grid))]);

/** Every grid of nine tolls, each as an array of nine values 1..3. */
export function* allOutcomes() {
  for (let n = 0; n < OUTCOMES; n++) {
    const g = [];
    let x = n;
    for (let i = 0; i < CELLS; i++) { g.push(1 + (x % 3)); x = Math.floor(x / 3); }
    yield g;
  }
}
