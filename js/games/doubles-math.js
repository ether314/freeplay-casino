// Lucky Doubles: roll two dice. Matching faces (1-1, 2-2 … 6-6) win 4.76:1 (the stake comes back as well). Otherwise the stake
// is lost. Exact odds: 6 of 36 rolls match, so the return is 6/36 × 5.76 = 96%. Pure functions only, so
// tools/simulate-doubles.mjs can enumerate all 36 rolls.
export const PAY = 4.76;
// Player-favoured variant: 5.12:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 5.12;

/** True when the two dice match. */
export const isDouble = (a, b) => a === b;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
