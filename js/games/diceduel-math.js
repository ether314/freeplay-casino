// Dice Duel: you and the house each roll two dice. A higher total wins 0.91:1 (stake back as well); a lower total loses;
// equal totals push (the stake comes back). Pure functions only, so tools/simulate-diceduel.mjs can enumerate all 1,296
// pairs of rolls (36 × 36).
export const PAY = 0.91;

/** Result of a duel between two totals: 'win', 'lose' or 'push'. */
export const result = (mine, theirs) => (mine > theirs ? 'win' : mine < theirs ? 'lose' : 'push');

/** Units returned for a stake and a result. A push returns the stake. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, res) => (res === 'win' ? Math.round(stake * (1 + PAY)) : res === 'push' ? stake : 0);
