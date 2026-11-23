// Two Faces: choose two different faces of a die. Roll one die. If either of your faces comes up, the bet pays 1.88:1 (the stake back
// too). Otherwise the stake is lost. Two of the six faces win, so the return is 2/6 × 2.88 = 96%. Pure functions only, so
// tools/simulate-twofaces.mjs can enumerate every pair of picks against every roll.
export const PAY = 1.88;
// Player-favoured variant: 2.06:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 2.06;

/** True when the rolled face is one of the two picked faces. */
export const inPicks = (picks, roll) => picks.includes(roll);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
