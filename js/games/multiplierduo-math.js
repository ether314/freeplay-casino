// Multiplier Duo: two cards are turned over, a prize card and a multiplier card, each drawn on its own from a ten-card strip. The spin pays
// prize times multiplier, as a multiple of the stake (stake back inside it). The return is the average prize times the average multiplier
// (the two draws are independent), exact over all 10 x 10 = 100 pairs (tools/simulate-multiplierduo.mjs). Pure functions only.
export const PRIZES = [0, 0, 0, 0, 0, 0.4, 0.4, 0.8, 0.8, 2.4]; // average 0.48
export const MULTS = [1, 1, 1, 1, 1, 1, 1, 1, 2, 10]; // average 2.0
/** The Boost: the top prize card is 2.7 instead of 2.4, so the average prize is 0.51 and the return 102%. */
export const BOOST_PRIZES = [0, 0, 0, 0, 0, 0.4, 0.4, 0.8, 0.8, 2.7];

/** The Wild strips: the same averages (prize 0.48, multiplier 2.0), so the same 96% return, but seven prize cards are blank and the money sits in three
 * bigger prizes and a single x11 multiplier. Return = average prize x average multiplier, exact over the 100 pairs (tools/simulate-multiplierduo.mjs). */
export const WILD = { prizes: [0, 0, 0, 0, 0, 0, 0, 0.6, 1.2, 3], mults: [1, 1, 1, 1, 1, 1, 1, 1, 1, 11] };
/** The Boost's Wild strips: the top prize 3.3 (average prize 0.51), so the same 102% as the Calm Boost. */
export const BOOST_WILD = { prizes: [0, 0, 0, 0, 0, 0, 0, 0.6, 1.2, 3.3], mults: [1, 1, 1, 1, 1, 1, 1, 1, 1, 11] };

/** The pay, as a multiple of the stake, for prize card `p` and multiplier card `m` (indexes 0..9 into the strips). */
export const multipleFor = (p, m, prizes = PRIZES, mults = MULTS) => prizes[p] * mults[m];

/** Units returned for a stake in units (whole ₿). Whole cents for whole-₿ stakes. */
export const returnFor = (stake, p, m, prizes = PRIZES, mults = MULTS) => Math.round(stake * multipleFor(p, m, prizes, mults));
