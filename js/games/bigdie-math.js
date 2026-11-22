// Big Die: roll one die. A 5 or 6 (two of the six faces) pays 1.88:1 (the stake back too). Anything else loses. The return is
// 2/6 × 2.88 = 96%. Pure functions only, so tools/simulate-bigdie.mjs can enumerate all six faces.
export const PAY = 1.88;

/** True for a 5 or a 6. */
export const isBig = (face) => face >= 5;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
