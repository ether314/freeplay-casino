// Tightrope: a marker stands in the middle of a rope with three steps of rope on each side (positions -3 to +3, starting at 0). It is moved by up to 14 coin flips, one step right for heads and
// one step left for tails (2^14 = 16,384 equally likely flip lists). If it reaches -3 or +3 it falls off and the walk stops. It can only fall on an odd step: 3, 5, 7, 9, 11 or 13. The step on which
// it falls (or staying on for all 14) pays: 4,096 / 3,072 / 2,304 / 1,728 / 1,296 / 972 lists fall on steps 3 / 5 / 7 / 9 / 11 / 13 and 2,916 stay on. Pays are multiples of the stake (stake back
// inside), exact over all lists (tools/simulate-tightrope.mjs). Pure functions only, so the simulator runs the same code as the game.
export const EDGE = 3;
export const STEPS = 14;
export const LISTS = 16384;
/** The seven outcomes: fell on step 3, 5, 7, 9, 11, 13, or stayed on. */
export const BANDS = ['Falls on step 3', 'Falls on step 5', 'Falls on step 7', 'Falls on step 9', 'Falls on step 11', 'Falls on step 13', 'Stays on all 14'];

/** Lists by outcome (BANDS order), counted in tools/simulate-tightrope.mjs. */
export const COUNTS = [4096, 3072, 2304, 1728, 1296, 972, 2916];
/** Pay (a multiple of the stake) by outcome. 96.0000%: 4,096 x 0.3 + 3,072 x 0.52 + 2,304 x 0.8 + 1,728 x 1.3 + 1,296 x 2 + 972 x 2.5 + 2,916 x 1.3 = 15,728.64 = 0.96 x 16,384. */
export const PAYS = [0.3, 0.52, 0.8, 1.3, 2, 2.5, 1.3];
/** The Boost: every outcome but falling on step 7 or 9 pays a little more: 0.33x, 0.53x, 0.8x, 1.3x, 2.16x, 2.6x and 1.48x, for a 102.0000% return (4,096 x 0.03 + 3,072 x 0.01 + 1,296 x 0.16 + 972 x 0.1 + 2,916 x 0.18 = 983.04 more). */
export const BOOST_PAYS = [0.33, 0.53, 0.8, 1.3, 2.16, 2.6, 1.48];
/** The Wild table: the same 96% return, but falling on step 3 (4,096 lists in 16,384) pays nothing and the money moves to the longer walks. */
export const WILD_PAYS = [0, 0.14, 1, 2, 2.5, 3.3, 1.06];
/** The Boost's Wild table: the same increments as the Boost table, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0.03, 0.15, 1, 2, 2.66, 3.4, 1.24];

/** Walk a list of flips (an array of STEPS values, 1 = right, 0 = left): the positions after each step until the marker falls or the steps run out, the step it fell on (0 if it stayed on). */
export function walk(flips) {
  const path = [0];
  let p = 0;
  for (let i = 0; i < flips.length; i++) {
    p += flips[i] ? 1 : -1;
    path.push(p);
    if (Math.abs(p) === EDGE) return { path, fell: i + 1, side: p > 0 ? 'right' : 'left' };
  }
  return { path, fell: 0, side: null };
}
/** The BANDS index of a walk. */
export const bandOf = (w) => (w.fell === 0 ? 6 : (w.fell - 3) / 2);

/** The flips of a list number n (0 to 16,383): bit i is flip i + 1. */
export const flipsOf = (n) => Array.from({ length: STEPS }, (_, i) => (n >> i) & 1);

/** Units returned for a stake in units (whole ₿) and a list number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[bandOf(walk(flipsOf(n)))]);
