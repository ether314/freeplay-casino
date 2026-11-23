// No Six: roll three dice. If none shows a 6 (125 of the 216 rolls) the bet pays 0.66:1 (the stake back too). Any 6 loses. The return
// is 125/216 × 1.66 = 96.06%. Pure functions only, so tools/simulate-nosix.mjs can enumerate all 216 rolls.
export const PAY = 0.66;
// Player-favoured variant: 0.76:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 0.76;

/** True when none of the three dice shows a 6. */
export const noSix = (a, b, c) => a !== 6 && b !== 6 && c !== 6;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
