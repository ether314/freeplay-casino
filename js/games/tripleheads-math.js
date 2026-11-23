// Triple Heads: three fair coins are flipped. Three heads pays 6.68:1 (the stake back too). Anything else loses. One of the eight
// equally likely outcomes wins, so the return is 1/8 × 7.68 = 96%. Pure functions only, so tools/simulate-tripleheads.mjs can
// enumerate all eight outcomes.
export const PAY = 6.68;
// Player-favoured variant: 7.16:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 7.16;

/** True when all three coins land heads (encoded as true). */
export const allHeads = (c1, c2, c3) => c1 && c2 && c3;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
