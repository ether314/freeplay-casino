// Lantern Row: twelve lanterns hang in a row and each is lit or dark with equal chance (2^12 = 4,096 equally likely rows). The game finds the longest gap, the most dark lanterns in a row (the
// leftmost on a tie), and outlines it. The gap pays by band: 0 or 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 or more dark in a row happen in 377 / 1,328 / 1,167 / 653 / 315 / 144 / 64 / 28 / 20 rows
// (the 20 are 9 in 12, 3 in 12, ... down to all 12 dark). Pays are multiples of the stake (stake back inside), exact over all rows (tools/simulate-lanternrow.mjs). Pure functions only, so the
// simulator runs the same code as the game.
export const LANTERNS = 12;
export const ROWS = 4096;
/** The nine bands as text, in order. */
export const BANDS = ['0 or 1', '2', '3', '4', '5', '6', '7', '8', '9 or more'];

/** Rows by band, counted in tools/simulate-lanternrow.mjs. */
export const COUNTS = [377, 1328, 1167, 653, 315, 144, 64, 28, 20];
/** Pay (a multiple of the stake) by band. 96.0000%: 377 x 1 + 1,328 x 0.4 + 1,167 x 0.53 + 653 x 0.8 + 315 x 1.23 + 144 x 2 + 64 x 4 + 28 x 10 + 20 x 33.58 = 3,932.16 = 0.96 x 4,096. */
export const PAYS = [1, 0.4, 0.53, 0.8, 1.23, 2, 4, 10, 33.58];
/** The Boost: 8 and 9 or more dark in a row pay 11.02x and 44.44x, for a 102.0000% return (28 x 1.02 + 20 x 10.86 = 245.76 more). */
export const BOOST_PAYS = [1, 0.4, 0.53, 0.8, 1.23, 2, 4, 11.02, 44.44];
/** The Wild table: the same 96% return, but 2 or 3 dark in a row (2,495 rows in 4,096) pays nothing and the money moves to the longer gaps. */
export const WILD_PAYS = [1.5, 0, 0, 1.02, 2, 3, 6, 12, 45.93];
/** The Boost's Wild table: the same +1.02 and +10.86 on 8 and 9 or more, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [1.5, 0, 0, 1.02, 2, 3, 6, 13.02, 56.79];

/** The longest dark gap of a row (an array of 12 values, 1 = lit, 0 = dark): { length, start }, the leftmost on a tie. */
export function longestDark(row) {
  let best = { length: 0, start: 0 };
  let run = 0;
  row.forEach((v, i) => {
    run = v ? 0 : run + 1;
    if (run > best.length) best = { length: run, start: i - run + 1 };
  });
  return best;
}
/** The band (0 to 8) of a gap length. */
export const bandOf = (length) => (length <= 1 ? 0 : Math.min(length - 1, 8));
export const bandOfRow = (row) => bandOf(longestDark(row).length);

/** Units returned for a stake in units (whole ₿) and a row. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, row, pays = PAYS) => Math.round(stake * pays[bandOfRow(row)]);

/** Every row, as arrays of 12 values (1 = lit, 0 = dark). */
export function* allRows() {
  for (let n = 0; n < ROWS; n++) {
    const a = [];
    for (let i = 0; i < LANTERNS; i++) a.push((n >> i) & 1);
    yield a;
  }
}
