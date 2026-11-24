// Pick a Card: four cards lie face down; one hides the win, placed at random when you play. Picking it pays 2.84:1 (the stake back
// too). Each of the four choices is equally likely to hold it, so the return is 1/4 × 3.84 = 96%. Pure functions only, so
// tools/simulate-pickcard.mjs can check every choice.
export const BOOST_PAY = 3.08; // 1.02 × 4 − 1, so the boost returns 102.0000% exactly
export const PAY = 2.84;
export const CARDS = 4;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
