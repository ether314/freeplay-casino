// Mirror Run: seven symbols, each one of three (A, B or C, also a shape and a colour), are drawn on their own (3^7 = 2,187 equally likely strings). A mirror run is a stretch of
// neighbouring symbols that reads the same forwards and backwards (a palindrome: ABA, ABBA, CABAC); one symbol on its own counts as a run of 1. The game finds the longest mirror run,
// the leftmost one on a tie, and lights it. Its length, 1 to 7, pays: strings by longest run 1..7 are 6, 120, 750, 522, 552, 156, 81 (the whole string a mirror is 3^4 = 81). The pay is a
// multiple of the stake (stake back inside it). Exact over all 2,187 strings (tools/simulate-mirrorrun.mjs). Pure functions only, so the simulator runs the same code as the game.
export const LENGTH = 7;
export const SYMBOLS = 3;
export const STRINGS = 2187;

/** Strings by longest mirror run 1..7 (index 0 unused), counted in tools/simulate-mirrorrun.mjs. */
export const COUNTS = [0, 6, 120, 750, 522, 552, 156, 81];
/** Pay (a multiple of the stake) by longest mirror run 1..7. 96.0000%: 6 x 33.72 + 120 x 3 + 750 x 0.3 + 522 x 0.5 + 552 x 0.6 + 156 x 1.5 + 81 x 6 = 2,099.52 = 0.96 x 2,187. */
export const PAYS = [0, 33.72, 3, 0.3, 0.5, 0.6, 1.5, 6];
/** The Boost: runs of 1, 2 and 7 pay 40.09, 3.1 and 7, for a 102.0000% return (6 x 6.37 + 120 x 0.1 + 81 x 1 = 131.22 more). */
export const BOOST_PAYS = [0, 40.09, 3.1, 0.3, 0.5, 0.6, 1.5, 7];
/** The Wild table: the same 96% return, but a longest run of 3 or 4 (1,272 strings in 2,187) pays nothing and the money moves to the other lengths. */
export const WILD_PAYS = [0, 11.92, 3, 0, 0, 1, 3, 8];
/** The Boost's Wild table: the same +6.37, +0.1 and +1, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 18.29, 3.1, 0, 0, 1, 3, 9];

/** The longest mirror run of a string (an array of symbols 0 to 2), by expanding around every centre: { length, start }, the leftmost on a tie. */
export function longestMirror(s) {
  let best = { length: 1, start: 0 };
  const grow = (l, r) => {
    while (l >= 0 && r < s.length && s[l] === s[r]) { l--; r++; }
    const length = r - l - 1;
    const start = l + 1;
    if (length > best.length || (length === best.length && start < best.start)) best = { length, start };
  };
  for (let c = 0; c < s.length; c++) { grow(c, c); grow(c, c + 1); }
  return best;
}

export const lengthOf = (s) => longestMirror(s).length;

/** Units returned for a stake in units (whole ₿) and a string. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, s, pays = PAYS) => Math.round(stake * pays[lengthOf(s)]);

/** Every string, as arrays of seven symbols 0 to 2. */
export function* allStrings() {
  for (let n = 0; n < STRINGS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < LENGTH; i++) { a.push(m % 3); m = Math.floor(m / 3); }
    yield a;
  }
}
