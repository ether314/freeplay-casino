// Gap Fill: three different numbers are drawn from 1 to 9, all C(9,3) = 84 draws equally likely. Sort them; the smaller of the two gaps between
// neighbors is the smallest gap, 1 to 4. A wider smallest gap means the numbers are spread out, and it pays more, as a multiple of the stake
// (stake back inside it). Smallest gap 1: 49 draws, 2: 25, 3: 9, 4: 1 (only 1, 5, 9). Exact over all 84 draws (tools/simulate-gapfill.mjs). Pure functions only.
export const MAX = 9;
export const DRAWS = 84;

/** Pay (a multiple of the stake) by smallest gap, index 1 to 4 (index 0 unused). Gap 4 is the one draw 1-5-9, 1 in 84. */
export const PAYS = [0, 0.2, 1, 4, 9.84];
/** The Boost: gap 4 pays 14.88, for a 102% return. */
export const BOOST_PAYS = [0, 0.2, 1, 4, 14.88];
/** The Wild table: the same 96% return, but a smallest gap of 1 (49 draws in 84) pays nothing and the money moves to gaps 2, 3 and 4.
 * 25 x 1 + 9 x 5 + 1 x 10.64 = 80.64 = 0.96 x 84, exact (tools/simulate-gapfill.mjs). */
export const WILD_PAYS = [0, 0, 1, 5, 10.64];
/** The Boost's Wild table: the same +5.04 on gap 4 as the Calm Boost, so 15.68 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 1, 5, 15.68];

/** The smallest gap between neighbors of three drawn numbers (any order). */
export function minGap(numbers) {
  const [a, b, c] = [...numbers].sort((x, y) => x - y);
  return Math.min(b - a, c - b);
}

/** Units returned for a stake in units (whole ₿) and three drawn numbers. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, numbers, pays = PAYS) => Math.round(stake * pays[minGap(numbers)]);

/** Every draw of three different numbers from 1 to 9, each as an ascending array. */
export function* allDraws() {
  for (let a = 1; a <= MAX; a++) for (let b = a + 1; b <= MAX; b++) for (let c = b + 1; c <= MAX; c++) yield [a, b, c];
}
