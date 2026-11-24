// Dice Climb: pick how many safe rolls you will make (1 to 5). Each roll of a six-sided die is a bust on a 1 or a 2, and safe
// on 3 to 6. You win when the first k rolls are all safe, and lose on the first bust. A safe roll has a chance of 2/3, so the
// chance of k safe rolls is (2/3)^k. The base multiples are exact at 96%: 0.96 ÷ (2/3)^k is 1.44, 2.16, 3.24, 4.86 and 7.29.
// tools/simulate-diceclimb.mjs enumerates every sequence of rolls.
export const FACES = 6;
export const BUST_FACES = [1, 2];
export const PICKS = [1, 2, 3, 4, 5];

/** The chance that the first k rolls are all safe. */
export function chanceOf(k) {
  return (2 / 3) ** k;
}

/** The multiple (stake included) each pick returns on the base: exact 96%. */
export const MULTIPLES = { 1: 1.44, 2: 2.16, 3: 3.24, 4: 4.86, 5: 7.29 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { 1: 1.53, 2: 2.3, 3: 3.44, 4: 5.16, 5: 7.75 };

/** Is a roll safe? */
export const isSafe = (face) => !BUST_FACES.includes(face);

/** The stake back plus its multiple when the first `picked` rolls were all safe; 0 otherwise. */
export function returnFor(stake, picked, won, multiples = MULTIPLES) {
  return won ? Math.round(stake * multiples[picked]) : 0;
}
