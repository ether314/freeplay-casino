// Mixed Coins: two fair coins are flipped. If they land differently (one heads, one tails) the bet pays 0.92:1 (the stake back too).
// Matching faces lose. Two of the four equally likely outcomes win, so the return is 2/4 × 1.92 = 96%. Pure functions only, so
// tools/simulate-mixedcoins.mjs can enumerate all four outcomes.
export const PAY = 0.92;
// Player-favoured variant: 1.04:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 1.04;

/** True when the two coins differ (heads encoded as true). */
export const mixed = (c1, c2) => c1 !== c2;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
