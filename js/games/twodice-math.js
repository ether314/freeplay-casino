// Two Dice Total: bet on the total of two dice (2 to 12). Each total pays its odds so the return is 96% before rounding.
// Payouts are whole cents, rounded down, so the exact return is a little under 96%; the simulator prints the exact figure.
// Pure functions only, so tools/simulate-twodice.mjs can enumerate all 36 rolls.

export const TARGET = 0.96;
export const TOTALS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Number of the 36 equally likely rolls that make this total. */
export const ways = (total) => 6 - Math.abs(total - 7);

/**
 * Units returned for a stake (in units, so $1.00 = 100) on a total, rounded down to whole units.
 * The exact return is stake × 0.96 × 36 / ways = stake × 3456 / (100 × ways).
 */
export const returnFor = (stake, total, num = 3456) => Math.floor((stake * num) / (100 * ways(total)));

// Player-favoured: 102% before rounding (3672 = 3456 × 1.02 / 0.96). Rounding down to cents gives a little under 102%.
export const BOOST_NUM = 3672;
