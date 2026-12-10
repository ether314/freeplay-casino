// Even Odd Split: six dice are rolled (6^6 = 46,656 equally likely rolls) and the number of even faces (2, 4 or 6) pays: 0 to 6 even dice in C(6,k) x 3^6 rolls, which is 729 / 4,374 / 10,935 /
// 14,580 / 10,935 / 4,374 / 729. The middle splits are the most likely and pay least; all six alike in parity pays most. Pays are multiples of the stake (stake back inside), exact over all rolls
// (tools/simulate-evenoddsplit.mjs). Pure functions only.
export const DICE = 6;
export const ROLLS = 46656;
/** The bands, in the order of COUNTS and the pay tables: even dice 0..6. */
export const HANDS = ['No even dice', '1 even die', '2 even dice', '3 even dice', '4 even dice', '5 even dice', '6 even dice'];
/** Rolls by number of even dice, counted in tools/simulate-evenoddsplit.mjs. */
export const COUNTS = [729, 4374, 10935, 14580, 10935, 4374, 729];
/** 96.0000%: 729 x (10.72 + 6 x 1.5 + 15 x 0.6 + 20 x 0.2 + 15 x 0.6 + 6 x 1.5 + 10.72) = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [10.72, 1.5, 0.6, 0.2, 0.6, 1.5, 10.72];
/** 102.0000%: 0.92 more on none and on six even dice and 0.1 more on three (729 x (1.84 + 2) = 2,799.36 more). */
export const BOOST_PAYS = [11.64, 1.5, 0.6, 0.3, 0.6, 1.5, 11.64];
/** Wild, 96.0000%: three even dice (14,580 rolls in 46,656) pay nothing. */
export const WILD_PAYS = [9.72, 1.5, 0.8, 0, 0.8, 1.5, 9.72];
/** Boost Wild, 102.0000%: 1.92 more on none and on six even dice. */
export const BOOST_WILD_PAYS = [11.64, 1.5, 0.8, 0, 0.8, 1.5, 11.64];

export const evenCount = (dice) => dice.filter((d) => d % 2 === 0).length;
export const handOf = evenCount;
/** Dice to light: the even dice (none when there are none). */
export const scoringAt = (dice) => dice.map((d, i) => (d % 2 === 0 ? i : -1)).filter((i) => i >= 0);
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
