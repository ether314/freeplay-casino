// Low Card Drop: five dice are rolled (6^5 = 7,776 equally likely rolls) and the lowest face shown pays: a lowest face of 1 (4,651 rolls), 2 (2,101), 3 (781), 4 (211), 5 (31) or 6 (1: all five dice
// show a 6). The counts are (7-k)^5 - (6-k)^5. Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-lowdrop.mjs). Pure functions only.
export const DICE = 5;
export const ROLLS = 7776;
/** The bands, in the order of COUNTS and the pay tables: the lowest face, 1 to 6. */
export const HANDS = ['Lowest is 1', 'Lowest is 2', 'Lowest is 3', 'Lowest is 4', 'Lowest is 5', 'Lowest is 6'];
/** Rolls by lowest face, counted in tools/simulate-lowdrop.mjs. */
export const COUNTS = [4651, 2101, 781, 211, 31, 1];
/** 96.0000%: 4,651 x 0.3 + 2,101 x 0.6 + 781 x 2.4 + 211 x 7 + 31 x 38 + 279.66 = 7,464.96 = 0.96 x 7,776. */
export const PAYS = [0.3, 0.6, 2.4, 7, 38, 279.66];
/** 102.0000%: 0.5 more on a lowest face of 4, 2 more on 5 and 299.06 more on 6 (105.5 + 62 + 299.06 = 466.56 more). */
export const BOOST_PAYS = [0.3, 0.6, 2.4, 7.5, 40, 578.72];
/** Wild, 96.0000%: a lowest face of 1 (4,651 rolls in 7,776) pays nothing. */
export const WILD_PAYS = [0, 0.8, 3, 8, 30, 823.16];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [0, 0.8, 3, 8.5, 32, 1122.22];

export const lowestOf = (dice) => Math.min(...dice);
export const handOf = (dice) => lowestOf(dice) - 1;
/** Dice to light: the dice that show the lowest face. */
export const scoringAt = (dice) => { const m = lowestOf(dice); return dice.map((d, i) => (d === m ? i : -1)).filter((i) => i >= 0); };
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
