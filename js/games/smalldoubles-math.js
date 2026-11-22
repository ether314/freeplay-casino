// Small Doubles: roll two dice. A double of 1, 2 or 3 (1-1, 2-2 or 3-3: three of the 36 rolls) pays 10.52:1 (the stake back too).
// Other rolls, including doubles of 4 to 6, lose. The return is 3/36 × 11.52 = 96%. Pure functions only, so tools/simulate-smalldoubles.mjs
// can enumerate all 36 rolls.
export const PAY = 10.52;

/** True for a double of 1, 2 or 3. */
export const smallDouble = (a, b) => a === b && a <= 3;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
