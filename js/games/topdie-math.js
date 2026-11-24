// Top Die: roll three six-sided dice and predict the highest face (1 to 6). The chance that the highest is k is
// (k³ − (k − 1)³) ÷ 216: 1/216, 7/216, 19/216, 37/216, 61/216 and 91/216 for 1 to 6. Each pick pays the closest two-decimal
// multiple to a 96% return, so the return differs a little by pick. tools/simulate-topdie.mjs enumerates all 216 rolls.
export const DICE = 3;
export const FACES = 6;
export const PICKS = [1, 2, 3, 4, 5, 6];

/** The chance that the highest of the dice is exactly k. */
export function chanceOf(k) {
  return (k ** DICE - (k - 1) ** DICE) / FACES ** DICE;
}

/** The multiple (stake included) each pick returns on the base: the closest two-decimal multiple to 96% for that pick. */
export const MULTIPLES = { 1: 207.36, 2: 29.62, 3: 10.91, 4: 5.6, 5: 3.4, 6: 2.28 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { 1: 220.32, 2: 31.47, 3: 11.6, 4: 5.95, 5: 3.61, 6: 2.42 };

/** The highest face of a roll. */
export const highestOf = (rolls) => Math.max(...rolls);

/** The stake back plus its multiple when the highest face is `picked`; 0 otherwise. */
export function returnFor(stake, picked, highest, multiples = MULTIPLES) {
  return highest === picked ? Math.round(stake * multiples[picked]) : 0;
}
