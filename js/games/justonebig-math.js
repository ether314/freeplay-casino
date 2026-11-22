// Just One Big: roll two dice. If exactly one shows a 5 or 6 (sixteen of the 36 rolls), the bet pays 1.16:1 (the stake back too).
// Otherwise it loses, including when both or neither are big. The return is 16/36 × 2.16 = 96%. Pure functions only, so
// tools/simulate-justonebig.mjs can enumerate all 36 rolls.
export const PAY = 1.16;

/** True when exactly one of the two dice shows a 5 or 6. */
export const justOneBig = (a, b) => (a >= 5) !== (b >= 5);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
