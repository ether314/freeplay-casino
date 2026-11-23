// Majority Coins: three fair coins are flipped. Two or three heads pays 0.92:1 (the stake back too); fewer than two heads loses.
// Four of the eight equally likely outcomes win, so the return is 4/8 × 1.92 = 96%. Pure functions only, so
// tools/simulate-majoritycoins.mjs can enumerate all eight outcomes.
export const PAY = 0.92;
// Player-favoured variant: 1.04:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 1.04;

/** True when at least two of the three coins land heads (heads encoded as true). */
export const majorityHeads = (c1, c2, c3) => [c1, c2, c3].filter(Boolean).length >= 2;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
