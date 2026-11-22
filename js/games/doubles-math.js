// Lucky Doubles: roll two dice. Matching faces (1-1, 2-2 … 6-6) win 4.76:1 (the stake comes back as well). Otherwise the stake
// is lost. Exact odds: 6 of 36 rolls match, so the return is 6/36 × 5.76 = 96%. Pure functions only, so
// tools/simulate-doubles.mjs can enumerate all 36 rolls.
export const PAY = 4.76;

/** True when the two dice match. */
export const isDouble = (a, b) => a === b;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
