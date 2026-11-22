// Neighbour Dice: roll two dice. If the faces differ by exactly one (2 and 3, 5 and 4, …), it pays 2.46:1 (the stake comes back
// too). Otherwise the stake is lost. Ten of the 36 rolls are neighbours, so the return is 10/36 × 3.46 = 96.11%. Pure functions
// only, so tools/simulate-neighbour.mjs can enumerate all 36 rolls.
export const PAY = 2.46;

/** True when the two faces are neighbours (differ by exactly one). */
export const isNeighbour = (a, b) => Math.abs(a - b) === 1;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
