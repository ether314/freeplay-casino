// Both Big: roll two dice. If both show a 5 or 6 (four of the 36 rolls), the bet pays 7.64:1 (the stake back too). Otherwise it loses.
// The return is 4/36 × 8.64 = 96%. Pure functions only, so tools/simulate-bothbig.mjs can enumerate all 36 rolls.
export const PAY = 7.64;
// Player-favoured variant: 8.18:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 8.18;

/** True when both dice show a 5 or a 6. */
export const bothBig = (a, b) => a >= 5 && b >= 5;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
