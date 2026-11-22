// Face Pick: choose one face of a die (1 to 6). Roll one die. A match pays 4.76:1 (the stake back too). Otherwise the stake is lost.
// One of the six faces matches, so the return is 1/6 × 5.76 = 96%. Pure functions only, so tools/simulate-facepick.mjs can enumerate
// every pick against every roll.
export const PAY = 4.76;
// Player-favoured: 5.12:1 returns 1/6 × 6.12 = 102%.
export const BOOST_PAY = 5.12;

/** True when the rolled face equals the picked face. */
export const matchFace = (pick, roll) => pick === roll;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
