// Odd One Out: five dice are rolled (6^5 = 7,776 equally likely rolls). An odd one is a face that shows on exactly one die. The number of odd ones pays: none (306 rolls), one (1,950), two (1,200),
// three (3,600) or five (720); exactly four is impossible. Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-oddone.mjs). Pure functions only.
export const DICE = 5;
export const ROLLS = 7776;
/** The bands, in the order of COUNTS and the pay tables. */
export const HANDS = ['No odd one', 'One odd one', 'Two odd ones', 'Three odd ones', 'Five odd ones'];
/** Odd ones counted by band. */
export const ODDS = [0, 1, 2, 3, 5];
/** Rolls by band, counted in tools/simulate-oddone.mjs. */
export const COUNTS = [306, 1950, 1200, 3600, 720];
/** 96.0000%: 306 x 11.16 + 1,950 x 0.6 + 1,200 x 1.5 + 3,600 x 0.2 + 720 x 0.5 = 7,464.96 = 0.96 x 7,776. */
export const PAYS = [11.16, 0.6, 1.5, 0.2, 0.5];
/** 102.0000%: 101 / 100 more on none, 0.05 more on one and two odd ones (306 x 1.01 + 1,950 x 0.05 + 1,200 x 0.05 = 466.56). */
export const BOOST_PAYS = [12.17, 0.65, 1.55, 0.2, 0.5];
/** Wild, 96.0000%: three and five odd ones (4,320 rolls) pay nothing. */
export const WILD_PAYS = [12.41, 0.65, 2, 0, 0];
/** Boost Wild, 102.0000%. */
export const BOOST_WILD_PAYS = [13.42, 0.7, 2.05, 0, 0];

/** Faces that show on exactly one die: how many odd ones a roll (array of 5 faces) has. */
export const oddCount = (dice) => dice.filter((d) => dice.filter((e) => e === d).length === 1).length;
/** The band index of a roll. */
export const handOf = (dice) => ODDS.indexOf(oddCount(dice));
/** Dice to light: the odd ones, or all five when there is none. */
export const scoringAt = (dice) => (oddCount(dice) === 0 ? [0, 1, 2, 3, 4] : dice.map((d, i) => (dice.filter((e) => e === d).length === 1 ? i : -1)).filter((i) => i >= 0));
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
