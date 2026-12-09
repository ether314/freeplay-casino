// Tide Pools: six columns side by side, each 0, 1, 2 or 3 blocks tall and drawn on its own (all 4^6 = 4,096 sets equally likely). Rain falls on the row and fills every dip
// between taller columns: a column holds water up to the lower of the tallest column on its left and the tallest on its right (counting itself), minus its own height. The
// total water, 0 to 12 units, decides the pay as a multiple of the stake (stake back inside it): a dry row pays nothing, and the more water the pools hold the more it pays.
// Exact over all 4,096 column sets (tools/simulate-tidepools.mjs). Pure functions only, so the simulator runs the same code as the game.
export const COLUMNS = 6;
export const LEVELS = 4; // a column is 0 to 3 blocks tall
export const MAX_HEIGHT = 3;
export const OUTCOMES = 4096;

/** The bands of water: 0, 1, 2, 3, 4, 5, 6, 7 and 8 or more units. */
export const BAND_LABELS = ['0', '1', '2', '3', '4', '5', '6', '7', '8+'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [0, 0.2, 0.4, 0.7, 1, 1.6, 2.4, 4.12, 11.84];
/** The Boost: 7 units pay 5.29x and 8 or more pay 13.22x, for a 102% return. */
export const BOOST_PAYS = [0, 0.2, 0.4, 0.7, 1, 1.6, 2.4, 5.29, 13.22];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the big rows. 0, 1 and 2 units pay nothing; 3 units pay 0.3x up to 15x for 8 or more. */
export const WILD_PAYS = [0, 0, 0, 0.3, 0.8, 1.6, 4, 6.72, 15];
/** The Boost's Wild table: the same 102.0000% return, 7 units 6.94x and 8 or more 17.36x. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0.3, 0.8, 1.6, 4, 6.94, 17.36];

/** Units of water above each column: min(tallest on the left, tallest on the right) minus its own height, both sides counting the column itself. */
export function waterPerColumn(heights) {
  return heights.map((h, i) => {
    const left = Math.max(...heights.slice(0, i + 1));
    const right = Math.max(...heights.slice(i));
    return Math.min(left, right) - h;
  });
}

/** Total units of water held by the row. */
export const totalWater = (heights) => waterPerColumn(heights).reduce((a, b) => a + b, 0);

/** The band (0..8) for an amount of water. */
export const bandOf = (water) => Math.min(water, 8);

/** Units returned for a stake in units (whole ₿) and a set of column heights. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, heights, pays = PAYS) => Math.round(stake * pays[bandOf(totalWater(heights))]);

/** Every set of six column heights, each as an array of six values 0..3. */
export function* allOutcomes() {
  for (let n = 0; n < OUTCOMES; n++) {
    const hs = [];
    let x = n;
    for (let i = 0; i < COLUMNS; i++) { hs.push(x % LEVELS); x = Math.floor(x / LEVELS); }
    yield hs;
  }
}
