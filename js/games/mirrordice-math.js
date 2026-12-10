// Mirror Dice: six dice are rolled in a row (6^6 = 46,656 equally likely rolls). The row is folded in the middle, so the first die faces the last, the second the fifth and the third the fourth. Each
// facing pair that shows the same face is a mirror match. The number of matches, 0 to 3, pays: 27,000 / 16,200 / 3,240 / 216 rolls (C(3,k) x 6^k x 30^(3-k)). Pays are multiples of the stake (stake
// back inside), exact over all rolls (tools/simulate-mirrordice.mjs). Pure functions only.
export const DICE = 6;
export const ROLLS = 46656;
/** The bands, in the order of COUNTS and the pay tables: mirror matches 0..3. */
export const HANDS = ['No matches', 'One match', 'Two matches', 'Three matches'];
/** Rolls by mirror matches, counted in tools/simulate-mirrordice.mjs. */
export const COUNTS = [27000, 16200, 3240, 216];
/** 96.0000%: 27,000 x 0.4 + 16,200 x 0.8 + 3,240 x 5 + 216 x 22.36 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [0.4, 0.8, 5, 22.36];
/** 102.0000%: 0.1 more on one match, 0.3 more on two and 0.96 more on three (1,620 + 972 + 207.36 = 2,799.36 more). */
export const BOOST_PAYS = [0.4, 0.9, 5.3, 23.32];
/** Wild, 96.0000%: no match (27,000 rolls in 46,656) pays nothing. */
export const WILD_PAYS = [0, 1.5, 4, 34.86];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [0, 1.6, 4.3, 35.82];

/** The mirror pairs that match in a roll (array of 6 faces): the outer die of each matching pair, 0 to 2. */
export const matchesAt = (dice) => [0, 1, 2].filter((i) => dice[i] === dice[DICE - 1 - i]);
export const handOf = (dice) => matchesAt(dice).length;
/** Dice to light: both dice of each matching pair, in order. */
export const scoringAt = (dice) => matchesAt(dice).flatMap((i) => [i, DICE - 1 - i]).sort((a, b) => a - b);
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
