// Double Heads: two fair coins are flipped. Two heads pays 2.84:1 (the stake back too). Anything else loses. One of the four
// equally likely outcomes wins, so the return is 1/4 × 3.84 = 96%. Pure functions only, so tools/simulate-doubleheads.mjs can
// enumerate all four outcomes.
export const PAY = 2.84;
// Player-favoured variant: 3.08:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 3.08;

/** True when both coins land heads (heads encoded as true). */
export const bothHeads = (c1, c2) => c1 && c2;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
