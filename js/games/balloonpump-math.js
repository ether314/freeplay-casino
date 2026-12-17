// Balloon Pump: a balloon will pop on one of 24 pumps, each equally likely (24 cases). Before it is pumped the player chooses how many pumps to go for: 6, 12, 16, 18, 20 or 22. If the balloon is still whole
// after that many pumps (it pops on a later pump), the choice wins. The pay for each target is set so that EVERY target returns 96.0000%: a target of k wins in 24 - k of the 24 cases, so it pays 23.04 / (24 - k),
// which is exact to the hundredth for these six targets (1.28x, 1.92x, 2.88x, 3.84x, 5.76x, 11.52x). Pays are multiples of the stake (stake back inside), exact over the 24 cases for each target
// (tools/simulate-balloonpump.mjs). Pure functions only.
export const POPS = 24;
export const TARGETS = [6, 12, 16, 18, 20, 22];
/** Pay for a win by target. 96.0000%: (24 - k) x 23.04 / (24 - k) = 23.04 = 0.96 x 24. */
export const PAYS = [1.28, 1.92, 2.88, 3.84, 5.76, 11.52];
/** Boost, 102.0000%: 24.48 / (24 - k) = 1.36, 2.04, 3.06, 4.08, 6.12 and 12.24. */
export const BOOST_PAYS = [1.36, 2.04, 3.06, 4.08, 6.12, 12.24];
/** The balloon pops on pump `pop` (1 to 24). A target wins when the balloon survives it: pop is after the target. */
export const wins = (pop, targetIndex) => pop > TARGETS[targetIndex];
/** Units returned for a stake, the pump the balloon pops on (1 to 24) and the target index. */
export const returnFor = (stake, pop, targetIndex, pays = PAYS) => (wins(pop, targetIndex) ? Math.round(stake * pays[targetIndex]) : 0);
