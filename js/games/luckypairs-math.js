// Lucky Seven Pairs: six dice are rolled as three pairs (6^6 = 46,656 equally likely rolls): dice 1 and 2, dice 3 and 4, dice 5 and 6. A pair is lucky when its two dice add up to 7 or 11 (8 of its 36 ways).
// The number of lucky pairs, 0 to 3, pays: 21,952 / 18,816 / 5,376 / 512 rolls (C(3,k) x 8^k x 28^(3-k)). Pays are multiples of the stake (stake back inside), exact over all rolls
// (tools/simulate-luckypairs.mjs). Pure functions only.
export const DICE = 6;
export const ROLLS = 46656;
/** The bands, in the order of COUNTS and the pay tables: lucky pairs 0..3. */
export const HANDS = ['No lucky pair', 'One lucky pair', 'Two lucky pairs', 'Three lucky pairs'];
/** Rolls by lucky pairs, counted in tools/simulate-luckypairs.mjs. */
export const COUNTS = [21952, 18816, 5376, 512];
/** 96.0000%: 21,952 x 0.3 + 18,816 x 0.65 + 5,376 x 2 + 512 x 29.73 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [0.3, 0.65, 2, 29.73];
/** 102.0000%: 0.01 more on one lucky pair, 0.12 more on two and 3.84 more on three (188.16 + 645.12 + 1,966.08 = 2,799.36 more). */
export const BOOST_PAYS = [0.3, 0.66, 2.12, 33.57];
/** Wild, 96.0000%: no lucky pair (21,952 rolls in 46,656) pays nothing. */
export const WILD_PAYS = [0, 0.8, 3, 26.58];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [0, 0.81, 3.12, 30.42];

/** The pairs (0, 1, 2) whose two dice add up to 7 or 11. */
export const luckyPairs = (dice) => [0, 1, 2].filter((p) => { const s = dice[2 * p] + dice[2 * p + 1]; return s === 7 || s === 11; });
export const handOf = (dice) => luckyPairs(dice).length;
/** Dice to light: both dice of each lucky pair. */
export const scoringAt = (dice) => luckyPairs(dice).flatMap((p) => [2 * p, 2 * p + 1]);
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
