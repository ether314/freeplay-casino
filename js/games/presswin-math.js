// Press Your Win: a coin is flipped after Deal. Tails loses. Heads wins 1.92x, and then the player chooses: take it, press with a coin (heads again turns the 1.92x into 3.84x), or press with a die (a six turns it into 11.52x).
// Outcomes are numbered n = coin (0 tails, 1 heads) + 2 x second (0 to 5), 12 in all. The second roll is a die: the coin press wins on three of its six faces (an even face), the die press on one (face 0).
// Take pays 1.92x on a head (1/2): 0.96. Press with a coin pays 3.84x on 1/2 x 1/2 = 1/4: 0.96. Press with a die pays 11.52x on 1/2 x 1/6 = 1/12: 0.96. Every choice returns exactly 96.0000% (Boost: 2.04x, 4.08x, 12.24x, 102.0000%).
// Pays are multiples of the stake (stake back inside), exact over the 12 outcomes for every choice (tools/simulate-presswin.mjs). Pure functions only.
export const OUTCOMES = 12;
export const CHOICES = ['Take it', 'Press with a coin', 'Press with a die'];
/** Pay by choice. 96.0000%: 1/2 x 1.92 = 1/4 x 3.84 = 1/12 x 11.52 = 0.96. */
export const PAYS = [1.92, 3.84, 11.52];
/** Boost, 102.0000%: 2.04, 4.08, 12.24. */
export const BOOST_PAYS = [2.04, 4.08, 12.24];
/** The first flip (1 heads) and the second roll (0 to 5) of an outcome. */
export const partsOf = (n) => ({ heads: n % 2, roll: Math.floor(n / 2) });
/** Whether a press wins for a second roll: the coin press on an even face, the die press on face 0. */
export const pressWins = (choice, roll) => (choice === 1 ? roll % 2 === 0 : choice === 2 ? roll === 0 : true);
/** Whether a choice wins for an outcome: a head first, then the press if there is one. */
export const wins = (n, choice) => { const { heads, roll } = partsOf(n); return heads === 1 && pressWins(choice, roll); };
/** Units returned for a stake, the outcome and the choice (the choice is only made after a head). */
export const returnFor = (stake, n, choice, pays = PAYS) => (wins(n, choice) ? Math.round(stake * pays[choice]) : 0);
