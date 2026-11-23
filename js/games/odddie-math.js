// Odd Die: roll one die. An odd face (1, 3 or 5) pays 0.92:1 (the stake back too). An even face loses. Three of six faces win, so the
// return is 3/6 × 1.92 = 96%. Pure functions only, so tools/simulate-odddie.mjs can enumerate all six faces.
export const PAY = 0.92;
// Player-favoured variant: 1.04:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 1.04;

/** True for an odd face. */
export const isOddFace = (face) => face % 2 === 1;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
