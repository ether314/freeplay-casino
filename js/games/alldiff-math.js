// All Different: roll three dice. If all three faces differ, the bet pays 0.73:1 (the stake comes back too). Otherwise it loses.
// Exactly 120 of the 216 rolls have three different faces, so the return is 120/216 × 1.73 = 96.11%. Pure functions only, so
// tools/simulate-alldiff.mjs can enumerate all 216 rolls.
export const PAY = 0.73;

/** True when all three faces are different. */
export const allDifferent = (a, b, c) => a !== b && b !== c && a !== c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
