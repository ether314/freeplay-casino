// Sum Edge: three dice are rolled (6^3 = 216 equally likely rolls) and the sum, 3 to 18, pays by how far it is from the middle: the edges 3, 4, 17 and 18 (8 rolls), 5, 6, 15 and 16 (32 rolls),
// 7, 8, 13 and 14 (72 rolls), or the center 9 to 12 (104 rolls). The sums' counts are the coefficients of (x + x^2 + ... + x^6)^3, checked by convolution in tools/simulate-sumedge.mjs. Pays are
// multiples of the stake (stake back inside), exact over all rolls. Pure functions only.
export const DICE = 3;
export const ROLLS = 216;
/** The bands, in the order of COUNTS and the pay tables, the farthest from the middle first. */
export const HANDS = ['Sum 3, 4, 17 or 18', 'Sum 5, 6, 15 or 16', 'Sum 7, 8, 13 or 14', 'Sum 9 to 12'];
/** Rolls by band, counted in tools/simulate-sumedge.mjs. */
export const COUNTS = [8, 32, 72, 104];
/** 96.0000%: 8 x 10.62 + 32 x 1.5 + 72 x 0.6 + 104 x 0.3 = 207.36 = 0.96 x 216. */
export const PAYS = [10.62, 1.5, 0.6, 0.3];
/** 102.0000%: 0.82 more on the edges and 0.2 more on the next band (8 x 0.82 + 32 x 0.2 = 12.96 more). */
export const BOOST_PAYS = [11.44, 1.7, 0.6, 0.3];
/** Wild, 96.0000%: the center sums 9 to 12 (104 rolls in 216) pay nothing. */
export const WILD_PAYS = [6.92, 2.5, 1, 0];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [7.74, 2.7, 1, 0];

export const sumOf = (dice) => dice.reduce((a, b) => a + b, 0);
/** The band of a roll: by the distance of the sum from 10.5. */
export const handOf = (dice) => { const d = Math.abs(sumOf(dice) - 10.5); return d >= 6.5 ? 0 : d >= 4.5 ? 1 : d >= 2.5 ? 2 : 3; };
/** Dice to light: all three, since the sum is made of all of them. */
export const scoringAt = () => [0, 1, 2];
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
