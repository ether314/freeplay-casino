// Same Half: roll two dice. If both show a 1 to 3, or both show a 4 to 6, the bet pays 0.92:1 (the stake back too). A split roll loses.
// Eighteen of the 36 rolls win, so the return is 18/36 × 1.92 = 96%. Pure functions only, so tools/simulate-samehalf.mjs can enumerate all
// 36 rolls.
export const PAY = 0.92;
// Player-favoured variant: 1.04:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 1.04;

/** True when both dice land in the same half (1 to 3, or 4 to 6). */
export const sameHalf = (a, b) => (a <= 3) === (b <= 3);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
