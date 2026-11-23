// All Same: roll three dice. Three matching faces (six of the 216 rolls, one for each face) pay 33.56:1 (the stake back too). Anything
// else loses. The return is 6/216 × 34.56 = 96%. Pure functions only, so tools/simulate-allsame.mjs can enumerate all 216 rolls.
export const PAY = 33.56;
// Player-favoured variant: 35.72:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 35.72;

/** True when all three dice show the same face. */
export const allSame = (a, b, c) => a === b && b === c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
