// Four Faces: choose four of the six faces of a die. Roll one die. If it lands on one of your four faces the bet pays 0.44:1 (the stake
// back too). Otherwise the stake is lost. Four of six faces win, so the return is 4/6 × 1.44 = 96%. Pure functions only, so
// tools/simulate-fourfaces.mjs can enumerate every choice of four faces against every roll.
export const PAY = 0.44;
// Player-favoured variant: 0.53:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 0.53;

/** True when the rolled face is one of the four chosen faces. */
export const inFour = (picks, roll) => picks.includes(roll);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
