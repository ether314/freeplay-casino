// Five Faces: choose five of the six faces of a die. Roll one die. If it lands on one of your five faces the bet pays 0.15:1 (the stake
// back too). Otherwise the stake is lost. Five of six faces win, so the return is 5/6 × 1.15 = 95.83%. Pure functions only, so
// tools/simulate-fivefaces.mjs can enumerate every choice of five faces against every roll.
export const PAY = 0.15;
// Player-favoured variant: 0.22:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 0.22;

/** True when the rolled face is one of the five chosen faces. */
export const inFive = (picks, roll) => picks.includes(roll);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
