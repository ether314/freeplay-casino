// Exactly Two: three fair coins are flipped. Exactly two heads (three of the eight outcomes) pays 1.56:1 (the stake back too). Any other
// count loses. The return is 3/8 × 2.56 = 96%. Pure functions only, so tools/simulate-exactlytwo.mjs can enumerate all eight outcomes.
export const PAY = 1.56;
// Player-favoured variant: 1.72:1 profit (2.72× back), for 3/8 × 2.72 = 102.00% exactly.
export const BOOST_PAY = 1.72;

/** Number of heads among three coins (heads encoded as true). */
export const headCount = (a, b, c) => [a, b, c].filter(Boolean).length;

/** True when exactly two of the three coins land heads. */
export const exactlyTwo = (a, b, c) => headCount(a, b, c) === 2;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
