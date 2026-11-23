// Tails and Even: flip one coin and roll one die. Tails with an even face (2, 4 or 6) pays 2.84:1 (the stake back too). Anything else
// loses. Half the coin results and half the faces qualify, so 3 of 12 combinations win: return 3/12 × 3.84 = 96%. Pure functions only, so
// tools/simulate-tailseven.mjs can enumerate all twelve combinations.
export const PAY = 2.84;
// Player-favoured variant: 3.08:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 3.08;

/** True for tails with an even face (tails encoded as false in the heads flag). */
export const tailsAndEven = (heads, face) => !heads && face % 2 === 0;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
