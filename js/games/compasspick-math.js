// Compass Pick: eight directions around a compass. You pick one; a needle then lands on one of the eight, each equally likely. The pay depends on how
// far the needle landed from your pick, counted in steps around the circle (0 to 4): an exact hit pays most, one step away pays a little, two steps
// a little less, and three or four steps lose. Whichever direction you pick, every landing spot has the same chance of being 0, 1, 2, 3 or 4 steps from
// it (1 in 8 for 0 steps and 4 steps, 2 in 8 for 1, 2 and 3 steps), so the return is the same for every pick:
// (pay0 + 2 x pay1 + 2 x pay2) / 8 = (4 + 2.4 + 1.28) / 8 = 96%. Exact over all 8 x 8 pairs (tools/simulate-compasspick.mjs). Pure functions only.
export const SECTORS = 8;
export const NAMES = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
export const SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Pay (a multiple of the stake) by steps away from the pick, 0..4. */
export const PAYS = [4, 1.2, 0.64, 0, 0];
/** The Boost: an exact hit pays 4.48, for a 102% return. */
export const BOOST_PAYS = [4.48, 1.2, 0.64, 0, 0];
/** The Wild table: the same 96% return, but two steps away pays nothing too and the money moves to the exact hit and one step away.
 * (6.08 + 2 x 0.8) / 8 = 96%, exact (tools/simulate-compasspick.mjs). */
export const WILD_PAYS = [6.08, 0.8, 0, 0, 0];
/** The Boost's Wild table: the same +0.48 on an exact hit as the Calm Boost, so 6.56 for an exact 102%. */
export const BOOST_WILD_PAYS = [6.56, 0.8, 0, 0, 0];

/** Steps around the circle between two directions (0..4). */
export const steps = (a, b) => {
  const d = Math.abs(a - b) % SECTORS;
  return Math.min(d, SECTORS - d);
};

/** Units returned for a stake in units (whole ₿), the direction picked and the direction the needle landed on. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, pick, landed, pays = PAYS) => Math.round(stake * pays[steps(pick, landed)]);
