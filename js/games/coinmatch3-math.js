// Coin Match Three: three fair coins are flipped. If all three land the same way (all heads or all tails: two of the eight outcomes)
// the bet pays 2.84:1 (the stake back too). Otherwise it loses. Two of the eight outcomes win, so the return is 2/8 × 3.84 = 96%. Pure
// functions only, so tools/simulate-coinmatch3.mjs can enumerate all eight outcomes.
export const PAY = 2.84;

/** True when all three coins land the same way (heads encoded as true). */
export const allMatch = (a, b, c) => a === b && b === c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
