// Coupon Dice: four dice are rolled (6^4 = 1,296 equally likely rolls) and the number of different faces pays: one (6 rolls), two (210), three (720) or four (360). The counts are
// Stirling numbers S(4,k) x 6!/(6-k)! (tools/simulate-coupondice.mjs). Pays are multiples of the stake (stake back inside), exact over all rolls. Pure functions only.
export const DICE = 4;
export const ROLLS = 1296;
/** The bands, in the order of COUNTS and the pay tables: the number of different faces. */
export const HANDS = ['One face', 'Two faces', 'Three faces', 'Four faces'];
/** Rolls by band. */
export const COUNTS = [6, 210, 720, 360];
/** 96.0000%: 6 x 24.36 + 210 x 3 + 720 x 0.3 + 360 x 0.7 = 1,244.16 = 0.96 x 1,296. */
export const PAYS = [24.36, 3, 0.3, 0.7];
/** 102.0000%: 0.71 more on one face and 0.35 more on two faces (6 x 0.71 + 210 x 0.35 = 77.76 = 0.06 x 1,296). */
export const BOOST_PAYS = [25.07, 3.35, 0.3, 0.7];
/** Wild, 96.0000%: four different faces pay nothing. */
export const WILD_PAYS = [30.36, 3, 0.6, 0];
/** Boost Wild, 102.0000%. */
export const BOOST_WILD_PAYS = [31.07, 3.35, 0.6, 0];

/** How many different faces a roll (array of 4 faces) shows. */
export const distinct = (dice) => new Set(dice).size;
export const handOf = (dice) => distinct(dice) - 1;
/** Dice to light: the dice that share a face with another, or all four when every face is different. */
export const scoringAt = (dice) => (distinct(dice) === DICE ? [0, 1, 2, 3] : dice.map((d, i) => (dice.filter((e) => e === d).length >= 2 ? i : -1)).filter((i) => i >= 0));
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
