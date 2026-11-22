// Three Faces: choose three of the six faces of a die. Roll one die. If it lands on one of your three faces the bet pays 0.92:1
// (the stake back too). Otherwise the stake is lost. Three of six faces win, so the return is 3/6 × 1.92 = 96%. Pure functions only, so
// tools/simulate-threefaces.mjs can enumerate every choice of three faces against every roll.
export const PAY = 0.92;

/** True when the rolled face is one of the three chosen faces. */
export const inThree = (picks, roll) => picks.includes(roll);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
