// Either Big: roll two dice. If at least one shows a 5 or 6 (twenty of the 36 rolls), the bet pays 0.73:1 (the stake back too).
// Otherwise it loses. The return is 20/36 × 1.73 = 96.11%. Pure functions only, so tools/simulate-eitherbig.mjs can enumerate all
// 36 rolls.
export const PAY = 0.73;

/** True when at least one die shows a 5 or 6. */
export const eitherBig = (a, b) => a >= 5 || b >= 5;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
