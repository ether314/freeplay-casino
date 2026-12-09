// Balance Beam: six chips numbered 1 to 6 (they weigh their numbers, 21 in all) are split at random, three on the left pan and three on the right, all
// C(6,3) = 20 splits equally likely. The difference between the two pans is odd: 1, 3, 5, 7 or 9. A balanced beam (difference 1) is the most common and the
// most lopsided (difference 9: 1-2-3 against 4-5-6) is the rarest, and the pay grows with the difference, as a multiple of the stake (stake back inside it).
// Splits by difference 1, 3, 5, 7, 9: 6, 6, 4, 2, 2. Exact over all 20 splits (tools/simulate-balancebeam.mjs). Pure functions only.
export const CHIPS = [1, 2, 3, 4, 5, 6];
export const SPLITS = 20;

/** Pay (a multiple of the stake) by the difference between the pans (1, 3, 5, 7, 9). */
export const PAYS = { 1: 0.1, 3: 0.4, 5: 1, 7: 2, 9: 4.1 };
/** The Boost: a difference of 9 pays 4.7, for a 102% return. */
export const BOOST_PAYS = { 1: 0.1, 3: 0.4, 5: 1, 7: 2, 9: 4.7 };
/** The Wild table: the same 96% return, but differences of 1 and 3 (12 splits in 20) pay nothing and the money moves to 5, 7 and 9.
 * 4 x 1.5 + 2 x 3 + 2 x 3.6 = 19.2 = 0.96 x 20, exact (tools/simulate-balancebeam.mjs). */
export const WILD_PAYS = { 1: 0, 3: 0, 5: 1.5, 7: 3, 9: 3.6 };
/** The Boost's Wild table: the same +0.6 on a difference of 9 as the Calm Boost, so 4.2 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = { 1: 0, 3: 0, 5: 1.5, 7: 3, 9: 4.2 };

const TOTAL = CHIPS.reduce((a, b) => a + b, 0);

/** The weight difference between the pans when `left` (an array of three chip numbers) is on the left. */
export const difference = (left) => Math.abs(2 * left.reduce((a, b) => a + b, 0) - TOTAL);

/** Units returned for a stake in units (whole ₿) and the chips on the left pan. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, left, pays = PAYS) => Math.round(stake * pays[difference(left)]);

/** Every choice of three chips for the left pan, each as an ascending array. */
export function* allSplits() {
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) yield [CHIPS[a], CHIPS[b], CHIPS[c]];
}
