// Quad Heads: four fair coins are flipped. All four landing heads (one of the sixteen equally likely outcomes) pays 14.36:1 (the stake
// back too). Anything else loses. The return is 1/16 × 15.36 = 96%. Pure functions only, so tools/simulate-quadheads.mjs can
// enumerate all sixteen outcomes.
export const PAY = 14.36;
// Player-favoured variant: 15.32:1 profit (16.32× back), for 1/16 × 16.32 = 102.00% exactly.
export const BOOST_PAY = 15.32;

/** True when all four coins land heads (heads encoded as true). */
export const allFourHeads = (c1, c2, c3, c4) => c1 && c2 && c3 && c4;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
