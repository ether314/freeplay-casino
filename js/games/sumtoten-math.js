// Sum to Ten: roll a six-sided die until your rolls add up to 10 or more, and predict how many rolls that takes. The count is
// 2, 3, 4, or 5 or more (the last pick covers 5, 6, ... rolls). A roll of 1 to 6 needs at least two rolls to reach 10.
// Exact chances: 2 rolls 1/6, 3 rolls 11/24, 4 rolls 5/18, 5 or more rolls 7/72. Each pick pays the closest two-decimal
// multiple to a 96% return, so the return differs a little by pick. tools/simulate-sumtoten.mjs checks every chance.
export const TARGET = 10;
export const FACES = 6;
export const PICKS = [2, 3, 4, 5];

/** The pick a count of rolls falls into: 5 stands for 5 or more. */
export const bucketOf = (rolls) => Math.min(rolls, 5);

/** The exact chance of each pick. */
export const CHANCE = { 2: 1 / 6, 3: 11 / 24, 4: 5 / 18, 5: 7 / 72 };

/** The multiple (stake included) each pick returns on the base: the closest two-decimal multiple to 96%. */
export const MULTIPLES = { 2: 5.76, 3: 2.09, 4: 3.46, 5: 9.87 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { 2: 6.12, 3: 2.23, 4: 3.67, 5: 10.49 };

/** The stake back plus its multiple when the count of rolls falls in the picked bucket; 0 otherwise. */
export function returnFor(stake, picked, rolls, multiples = MULTIPLES) {
  return bucketOf(rolls) === picked ? Math.round(stake * multiples[picked]) : 0;
}
