// Heads and High: flip one coin and roll one die together. Heads with a 4, 5 or 6 wins 2.84:1 (the stake back too). Anything else loses.
// Half the coin results and half the die faces qualify, so a quarter of the 12 combinations win: return 3/12 × 3.84 = 96%. Pure functions
// only, so tools/simulate-headshigh.mjs can enumerate all 12 combinations.
export const PAY = 2.84;
// Player-favoured variant: 3.08:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 3.08;

/** True for heads with a die showing 4, 5 or 6 (heads encoded as true). */
export const headsAndHigh = (heads, face) => heads && face >= 4;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
