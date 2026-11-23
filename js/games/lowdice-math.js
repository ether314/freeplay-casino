// Low Dice: roll two dice. A total of 4 or less (six of the 36 rolls: 1+1, 1+2, 2+1, 1+3, 2+2, 3+1) pays 4.76:1 (the stake back
// too). Otherwise the stake is lost. The return is 6/36 × 5.76 = 96%. Pure functions only, so tools/simulate-lowdice.mjs can
// enumerate all 36 rolls.
export const PAY = 4.76;
// Player-favoured variant: 5.12:1 profit (6.12× back), for 6/36 × 6.12 = 102.00% exactly.
export const BOOST_PAY = 5.12;
export const LIMIT = 4;

/** True when the total is 4 or less. */
export const isLow = (a, b) => a + b <= LIMIT;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
