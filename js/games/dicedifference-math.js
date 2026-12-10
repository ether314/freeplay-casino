// Dice Difference: two dice are rolled (6^2 = 36 equally likely rolls) and the difference between them, 0 to 5, pays: 0 in 6 rolls, 1 in 10, 2 in 8, 3 in 6, 4 in 4 and 5 in 2 (the count for a
// difference d above 0 is 2 x (6 - d)). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-dicedifference.mjs). Pure functions only.
export const DICE = 2;
export const ROLLS = 36;
/** The bands, in the order of COUNTS and the pay tables: the difference, 0 to 5. */
export const HANDS = ['Difference 0', 'Difference 1', 'Difference 2', 'Difference 3', 'Difference 4', 'Difference 5'];
/** Rolls by difference, counted in tools/simulate-dicedifference.mjs. */
export const COUNTS = [6, 10, 8, 6, 4, 2];
/** 96.0000%: 6 x 0.4 + 10 x 0.5 + 8 x 0.7 + 6 x 1 + 4 x 2 + 2 x 3.78 = 34.56 = 0.96 x 36. */
export const PAYS = [0.4, 0.5, 0.7, 1, 2, 3.78];
/** 102.0000%: 0.01 more on a difference of 0 and of 1 and 1 more on 5 (0.06 + 0.1 + 2 = 2.16 more). */
export const BOOST_PAYS = [0.41, 0.51, 0.7, 1, 2, 4.78];
/** Wild, 96.0000%: a difference of 1 (10 rolls in 36) pays nothing. */
export const WILD_PAYS = [0.5, 0, 0.9, 1.5, 2.5, 2.68];
/** Boost Wild, 102.0000%: 0.08 more on a difference of 0 and 0.84 more on 5. */
export const BOOST_WILD_PAYS = [0.58, 0, 0.9, 1.5, 2.5, 3.52];

export const differenceOf = (dice) => Math.abs(dice[0] - dice[1]);
export const handOf = differenceOf;
/** Dice to light: both. */
export const scoringAt = () => [0, 1];
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
