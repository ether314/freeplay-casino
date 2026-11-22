// Low Three: roll three dice. A total of 7 or less (thirty-five of the 216 rolls) pays 4.93:1 (the stake back too). Anything else loses.
// The return is 35/216 × 5.93 = 96.08%. Pure functions only, so tools/simulate-lowthree.mjs can enumerate all 216 rolls.
export const PAY = 4.93;
export const LIMIT = 7;

/** True when the three dice total 7 or less. */
export const lowTotal = (a, b, c) => a + b + c <= LIMIT;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
