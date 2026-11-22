// Lone One: roll three dice. Exactly one die shows a 1 (75 of the 216 rolls) pays 1.76:1 (the stake back too). Otherwise it loses.
// The return is 75/216 × 2.76 = 95.83%. Pure functions only, so tools/simulate-loneone.mjs can enumerate all 216 rolls.
export const PAY = 1.76;
// Player-favoured: 1.94:1 returns 75/216 × 2.94 = 102.08%.
export const BOOST_PAY = 1.94;

/** Number of dice showing a 1. */
export const ones = (faces) => faces.filter((f) => f === 1).length;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
