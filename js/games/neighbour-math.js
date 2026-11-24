// Neighbour Dice: roll two dice. If the faces differ by exactly one (2 and 3, 5 and 4, …), it pays 2.46:1 (the stake comes back
// too). Otherwise the stake is lost. Ten of the 36 rolls are neighbours, so the return is 10/36 × 3.46 = 96.11%. Pure functions
// only, so tools/simulate-neighbour.mjs can enumerate all 36 rolls.
export const PAY = 2.46;
// Player-favoured variant: 2.67 is the closest two-decimal pay to 102% (1.02 × 36 ÷ 10 − 1 = 2.672), so the return is 101.94%.
export const BOOST_PAY = 2.67;

/** True when the two faces are neighbours (differ by exactly one). */
export const isNeighbour = (a, b) => Math.abs(a - b) === 1;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
