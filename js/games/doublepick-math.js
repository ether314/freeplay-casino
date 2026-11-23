// Double Pick: choose one face (1 to 6), then roll two dice. If both show your face (1 roll in 36) it pays 33.56:1 (the stake
// back too). Anything else loses. The return is 1/36 × 34.56 = 96.00%, the same for every face.
// Player-favoured variant: 35.72:1, for 1/36 × 36.72 = 102.00% exactly.
// Pure functions only, so tools/simulate-doublepick.mjs can enumerate all six faces and all 36 rolls.
export const PAY = 33.56;
export const BOOST_PAY = 35.72;

/** True when both dice show the chosen face. */
export const bothShow = (face, a, b) => a === face && b === face;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
