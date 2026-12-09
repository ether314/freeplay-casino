// Dial Spread: three dials each show a digit 0 to 9, every dial drawn on its own (all 1,000 outcomes equally likely, repeats allowed). The spread is the
// highest digit minus the lowest, 0 to 9. A spread of r has 10 outcomes for r = 0 and 6 x r x (10 - r) for r = 1 to 9: 10, 54, 96, 126, 144, 150, 144, 126, 96, 54.
// The middle spreads are the most common and pay the least; both a tight set of dials (small spread) and a wide one (large spread) pay more, as a multiple of the stake
// (stake back inside it). Exact over all 1,000 outcomes (tools/simulate-dialspread.mjs). Pure functions only, so the simulator runs the same code as the game.
export const DIALS = 3;
export const OUTCOMES = 1000;

/** Pay (a multiple of the stake) by spread 0..9. Three equal dials (spread 0) pay 20.7x, 1 in 100. */
export const PAYS = [20.7, 3, 1.2, 0.5, 0.2, 0.1, 0.2, 0.5, 1.2, 3];
/** The Boost: three equal dials pay 26.7x, for a 102% return. */
export const BOOST_PAYS = [26.7, 3, 1.2, 0.5, 0.2, 0.1, 0.2, 0.5, 1.2, 3];
/** The Wild table: the same 96% return, but spreads 3 to 7 (690 outcomes in 1,000) pay nothing and the money moves to the tight and wide ends.
 * 10 x 25.2 + 108 x 3 + 192 x 2 = 960 = 0.96 x 1,000, exact (tools/simulate-dialspread.mjs). */
export const WILD_PAYS = [25.2, 3, 2, 0, 0, 0, 0, 0, 2, 3];
/** The Boost's Wild table: the same +6 on three equal dials as the Calm Boost, so 31.2 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [31.2, 3, 2, 0, 0, 0, 0, 0, 2, 3];

/** The spread of three digits (any order). */
export const spread = (digits) => Math.max(...digits) - Math.min(...digits);

/** Units returned for a stake in units (whole ₿) and three digits. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, digits, pays = PAYS) => Math.round(stake * pays[spread(digits)]);

/** Every outcome of the three dials, each as [d1, d2, d3]. */
export function* allOutcomes() {
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) yield [a, b, c];
}
