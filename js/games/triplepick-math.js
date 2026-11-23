// Triple Pick: choose one face, then roll three dice. If all three show your face (1 roll in 216) it pays 206.36:1 (the stake
// back too). Anything else loses. The return is 1/216 × 207.36 = 96.00%, the same for every face.
// Player-favoured variant: 219.32:1, for 1/216 × 220.32 = 102.00% exactly.
// Pure functions only, so tools/simulate-triplepick.mjs can enumerate all six faces and 216 rolls.
export const PAY = 206.36;
export const BOOST_PAY = 219.32;

/** True when all three dice show the chosen face. */
export const allShow = (face, a, b, c) => a === face && b === face && c === face;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
