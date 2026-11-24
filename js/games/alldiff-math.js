// All Different: roll three dice. If all three faces differ, the bet pays 0.73:1 (the stake comes back too). Otherwise it loses.
// Exactly 120 of the 216 rolls have three different faces, so the return is 120/216 × 1.73 = 96.11%. Pure functions only, so
// tools/simulate-alldiff.mjs can enumerate all 216 rolls.
export const BOOST_PAY = 0.84;
// Player-favoured variant: 0.84 is the closest two-decimal pay to 102% (1.02 × 216 ÷ 120 − 1 = 0.836), so the return is 102.2222%.
export const PAY = 0.73;

/** True when all three faces are different. */
export const allDifferent = (a, b, c) => a !== b && b !== c && a !== c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
