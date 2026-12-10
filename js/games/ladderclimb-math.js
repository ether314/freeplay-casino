// Ladder Climb: five rails and six levels. At each level some rungs join neighboring rails, never two side by side (a rung between rails 1 and 2 rules out one between 2 and 3), which leaves
// 8 choices per level: no rung, one of four single rungs, or one of three pairs (1+3, 1+4, 2+4). All 8^6 = 262,144 ladders are equally likely. A marker starts on rail 1 and walks down; at a rung it
// crosses to the other rail. The rail it ends on pays; the far right is rarest. Ending on rails 1 to 5 happens in 98,488, 84,144, 49,752, 20,112 and 9,648 ladders. Pays are multiples of the
// stake (stake back inside), exact over all ladders (tools/simulate-ladderclimb.mjs). Pure functions only, so the simulator runs the same code as the game.
export const RAILS = 5;
export const LEVELS = 6;
export const LADDERS = 262144;
/** The 8 rung choices of one level, as the gaps (0 = between rails 1 and 2 ... 3 = between rails 4 and 5) that hold a rung. */
export const SETS = [[], [0], [1], [2], [3], [0, 2], [0, 3], [1, 3]];

/** Ladders by the rail the marker ends on (rails 1..5, index 0..4), counted in tools/simulate-ladderclimb.mjs. */
export const COUNTS = [98488, 84144, 49752, 20112, 9648];
/** Pay (a multiple of the stake) by end rail 1..5. 96.0000%: 98,488 x 0.3 + 84,144 x 0.6 + 49,752 x 1.2 + 20,112 x 3.2 + 9,648 x 4.93 = 251,658.24 = 0.96 x 262,144. */
export const PAYS = [0.3, 0.6, 1.2, 3.2, 4.93];
/** The Boost: ending on rail 3, 4 or 5 pays 1.24, 3.72 and 5.27, for a 102.0000% return (49,752 x 0.04 + 20,112 x 0.52 + 9,648 x 0.34 = 15,728.64 more). */
export const BOOST_PAYS = [0.3, 0.6, 1.24, 3.72, 5.27];
/** The Wild table: the same 96% return, but ending on rail 1 or 2 (182,632 ladders in 262,144) pays nothing and the money moves to rails 3 to 5. */
export const WILD_PAYS = [0, 0, 2.5, 3.1, 6.73];
/** The Boost's Wild table: the same +0.04, +0.52 and +0.34 on rails 3 to 5, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 2.54, 3.62, 7.07];

/** The marker's rail (0 to 4) after each level, starting rail included: an array of LEVELS + 1 rails. A ladder is an array of LEVELS indexes into SETS. */
export function pathOf(ladder, start = 0) {
  const path = [start];
  let p = start;
  for (const k of ladder) {
    for (const g of SETS[k]) { if (p === g) { p = g + 1; break; } if (p === g + 1) { p = g; break; } }
    path.push(p);
  }
  return path;
}
export const endRail = (ladder) => pathOf(ladder)[LEVELS];

/** Units returned for a stake in units (whole ₿) and a ladder. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, ladder, pays = PAYS) => Math.round(stake * pays[endRail(ladder)]);

/** Every ladder, as arrays of LEVELS indexes into SETS. */
export function* allLadders() {
  for (let n = 0; n < LADDERS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < LEVELS; i++) { a.push(m & 7); m >>= 3; }
    yield a;
  }
}
