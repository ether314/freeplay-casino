// Weighing Scale: ten weights marked 1 to 10 are each put on the left or the right pan of a scale at random (2^10 = 1,024 equally likely placements). The scale tips by the difference of the two
// pans, which is never 0 (the weights add up to 55, an odd number): 1, 3, 5, ... up to 55. The tip, in eight bands, pays: tips of 1 to 5 / 7 to 11 / 13 to 17 / 19 to 23 / 25 to 29 / 31 to 37 /
// 39 to 45 / 47 or more happen in 236 / 218 / 186 / 146 / 104 / 84 / 36 / 14 placements. Pays are multiples of the stake (stake back inside), exact over all placements
// (tools/simulate-weighingscale.mjs). Pure functions only, so the simulator runs the same code as the game.
export const WEIGHTS = 10;
export const PLACEMENTS = 1024;
/** The eight bands of the tip as text. */
export const BANDS = ['1 to 5', '7 to 11', '13 to 17', '19 to 23', '25 to 29', '31 to 37', '39 to 45', '47 or more'];

/** Placements by band, counted in tools/simulate-weighingscale.mjs. */
export const COUNTS = [236, 218, 186, 146, 104, 84, 36, 14];
/** Pay (a multiple of the stake) by band. 96.0000%: 236 x 0.3 + 218 x 0.4 + 186 x 0.5 + 146 x 0.7 + 104 x 1 + 84 x 2 + 36 x 4.9 + 14 x 12.96 = 983.04 = 0.96 x 1,024 . */
export const PAYS = [0.3, 0.4, 0.5, 0.7, 1, 2, 4.9, 12.96];
/** The Boost: tips of 31 to 37, 39 to 45 and 47 or more pay 2.05x, 5.3x and 16.02x, for a 102.0000% return (84 x 0.05 + 36 x 0.4 + 14 x 3.06 = 61.44 more). */
export const BOOST_PAYS = [0.3, 0.4, 0.5, 0.7, 1, 2.05, 5.3, 16.02];
/** The Wild table: the same 96% return, but a tip of 1 to 11 (454 placements in 1,024) pays nothing and the money moves to the bigger tips. */
export const WILD_PAYS = [0, 0, 0.6, 1, 1.5, 2.5, 4.54, 14];
/** The Boost's Wild table: the same +0.05, +0.4 and +3.06 on the last three bands, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0.6, 1, 1.5, 2.55, 4.94, 17.06];

/** The pans for a placement number n (0 to 1,023): bit i set = weight i + 1 on the right pan. */
export const sidesOf = (n) => Array.from({ length: WEIGHTS }, (_, i) => ((n >> i) & 1 ? 'R' : 'L'));
/** The total on each pan and the tip (the absolute difference) of a placement. */
export function weighOf(n) {
  let left = 0, right = 0;
  for (let i = 0; i < WEIGHTS; i++) { if ((n >> i) & 1) right += i + 1; else left += i + 1; }
  return { left, right, tip: Math.abs(right - left), heavier: right > left ? 'R' : 'L' };
}
/** The band (0 to 7) of a tip. */
export const bandOf = (tip) => (tip <= 5 ? 0 : tip <= 11 ? 1 : tip <= 17 ? 2 : tip <= 23 ? 3 : tip <= 29 ? 4 : tip <= 37 ? 5 : tip <= 45 ? 6 : 7);

/** Units returned for a stake in units (whole ₿) and a placement number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[bandOf(weighOf(n).tip)]);
