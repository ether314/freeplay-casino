// Dice Duel: you and the house each roll two dice. A higher total wins 0.91:1 (stake back as well); a lower total loses;
// equal totals push (the stake comes back). Pure functions only, so tools/simulate-diceduel.mjs can enumerate all 1,296
// pairs of rolls (36 × 36).
export const BOOST_PAY = 1.05;
// Player-favoured variant: 1.05 is the closest two-decimal pay to 102%. With 575 wins, 575 losses and 146 pushes in 1,296 pairs, the win pay that gives exactly 102% is (1.02 × 1296 − 146) ÷ 575 − 1 = 1.0451; 1.05 gives 102.2184%.
export const PAY = 0.91;

/** Result of a duel between two totals: 'win', 'lose' or 'push'. */
export const result = (mine, theirs) => (mine > theirs ? 'win' : mine < theirs ? 'lose' : 'push');

/** Units returned for a stake and a result. A push returns the stake. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, res, pay = PAY) => (res === 'win' ? Math.round(stake * (1 + pay)) : res === 'push' ? stake : 0);
