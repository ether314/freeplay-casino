// Odd Total: roll two dice. An odd total wins 0.92:1 (the stake back too); an even total loses. Eighteen of the 36 rolls are odd,
// so the return is 18/36 × 1.92 = 96%. Pure functions only, so tools/simulate-oddtotal.mjs can enumerate all 36 rolls.
export const PAY = 0.92;
// Player-favoured variant: 1.04:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 1.04;

/** True when the total of the two dice is odd. */
export const isOddTotal = (a, b) => (a + b) % 2 === 1;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
