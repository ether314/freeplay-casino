// Repeat Roll: roll a six-sided die until a face comes up for the second time, and predict how many rolls that takes (2 to 7).
// After six rolls the faces must have repeated, so the count is at most seven. The chance of a count k is
// 6 × 5 × … (k − 1 factors) × (k − 1) ÷ 6^k: 1/6, 5/18, 5/18, 5/27, 25/324 and 5/324 for 2 to 7 rolls.
// Each pay is the closest two-decimal multiple to the target for its count, so the return differs a little from count to
// count. tools/simulate-repeatroll.mjs enumerates all 6^7 sequences and prints each return exactly.
export const FACES = 6;
export const COUNTS = [2, 3, 4, 5, 6, 7];

/** The chance that the first repeated face shows on roll k (for 2 to 7). */
export function chanceOf(k) {
  let distinct = 1;
  for (let i = 0; i < k - 1; i++) distinct *= FACES - i;
  return (distinct * (k - 1)) / FACES ** k;
}

/** The multiple (stake included) each count returns on the base: the closest two-decimal multiple to 96% for that count. */
export const MULTIPLES = { 2: 5.76, 3: 3.46, 4: 3.46, 5: 5.18, 6: 12.44, 7: 62.21 };
/** The boost: the closest two-decimal multiple to 102% for each count. */
export const BOOST_MULTIPLES = { 2: 6.12, 3: 3.67, 4: 3.67, 5: 5.51, 6: 13.22, 7: 66.1 };

/** The stake back plus its multiple when the rolls take `picked` rolls; 0 otherwise. */
export function returnFor(stake, picked, rolled, multiples = MULTIPLES) {
  return rolled === picked ? Math.round(stake * multiples[picked]) : 0;
}
