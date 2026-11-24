// Roll and Flip: a six-sided die is rolled, and that many coins are flipped. Pick 'heads' to win when every coin lands heads, or
// 'tails' to win when at least one coin lands tails. The chance of all heads is 21/128: the die shows n with chance 1/6, and then
// n heads in a row has chance 1/2^n (tools/simulate-rollflip.mjs checks it over every die face and coin pattern). Each pick pays
// the closest two-decimal multiple to a 96% return, so the base returns 95.98% on 'heads' and 96.13% on 'tails'.
export const DIE_FACES = 6;
export const PICKS = ['heads', 'tails'];

/** The multiple (stake included) each pick returns on the base: the closest two-decimal multiple to 96%. */
export const MULTIPLES = { heads: 5.85, tails: 1.15 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { heads: 6.22, tails: 1.22 };

/** The chance that every coin lands heads: (1/6) × (1/2 + 1/4 + … + 1/64) = 21/128. */
export function chanceAllHeads() {
  let sum = 0;
  for (let n = 1; n <= DIE_FACES; n++) sum += 1 / 2 ** n;
  return sum / DIE_FACES;
}

/** flips: one boolean per coin, true for heads. Every coin must be heads for all heads. */
export const allHeads = (flips) => flips.length > 0 && flips.every(Boolean);

/** The stake back plus its multiple when the pick is right; 0 otherwise. */
export function returnFor(stake, pick, flips, multiples = MULTIPLES) {
  const right = pick === 'heads' ? allHeads(flips) : !allHeads(flips);
  return right ? Math.round(stake * multiples[pick]) : 0;
}
