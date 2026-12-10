// Ring Echo: a ring of 12 segments, each holding a value (a multiple of the stake). A pointer lands on one segment, all 12 equally
// likely. The spin pays the landed segment's value plus half of each neighbor's value (the ring wraps), stake back included.
// Every value counts once for itself and half for each of its two neighbors, so the return is the sum of the values over 6:
// 5.76 / 6 = 96%. Exact over the 12 stops (tools/simulate-ringecho.mjs). Pure functions only.
export const SEGMENTS = 12;

/** The values around the ring, clockwise from the top. One big segment, a few small ones, and blanks between them. */
export const VALUES = [0.1, 0, 0.3, 0, 0.6, 0, 0.3, 0, 0.1, 0, 4.36, 0];
/** The Boost: the big segment is worth 4.72, for a 102% return. */
export const BOOST_VALUES = [0.1, 0, 0.3, 0, 0.6, 0, 0.3, 0, 0.1, 0, 4.72, 0];
/** The Wild ring: the values still add to 5.76, so the return is the same 96% (sum / 6), but they sit in two spikes instead of five small segments:
 * half the stops pay nothing, and the big stops pay 2x, 4x and 1.76x. */
export const WILD_VALUES = [0, 0, 0, 1.76, 0, 0, 0, 0, 0, 4, 0, 0];
/** The Boost's Wild ring: the big spike is worth 4.36 (values add to 6.12), so the same 102% as the Calm Boost. */
export const BOOST_WILD_VALUES = [0, 0, 0, 1.76, 0, 0, 0, 0, 0, 4.36, 0, 0];

/** The pay, as a multiple of the stake, when the pointer lands on segment `i`. */
export const multipleAt = (i, values = VALUES) => values[i] + 0.5 * (values[(i + SEGMENTS - 1) % SEGMENTS] + values[(i + 1) % SEGMENTS]);

/** Units returned for a stake in units (whole ₿) and a landed segment. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, i, values = VALUES) => Math.round(stake * multipleAt(i, values));
