// Run Dice: five dice are rolled in order (6^5 = 7,776 equally likely rolls). A run is dice side by side that show the same face; the longest run pays: five dice (6 rolls), four (60), three (510),
// two (3,450) or no run at all (3,750). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-rundice.mjs). Pure functions only.
export const DICE = 5;
export const ROLLS = 7776;
/** The bands, in the order of COUNTS and the pay tables: longest run 5, 4, 3, 2, then none. */
export const HANDS = ['Run of five', 'Run of four', 'Run of three', 'Run of two', 'No run'];
export const LENGTHS = [5, 4, 3, 2, 1];
/** Rolls by band, counted in tools/simulate-rundice.mjs. */
export const COUNTS = [6, 60, 510, 3450, 3750];
/** 96.0000%: 6 x 274.16 + 60 x 12 + 510 x 3 + 3,450 x 0.6 + 3,750 x 0.4 = 7,464.96 = 0.96 x 7,776. */
export const PAYS = [274.16, 12, 3, 0.6, 0.4];
/** 102.0000%: 40.76 more on a run of five, 2 more on four and 0.2 more on three (6 x 40.76 + 60 x 2 + 510 x 0.2 = 466.56). */
export const BOOST_PAYS = [314.92, 14, 3.2, 0.6, 0.4];
/** Wild, 96.0000%: no run (3,750 rolls in 7,776) pays nothing. */
export const WILD_PAYS = [231.66, 14, 3.5, 1, 0];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [272.42, 16, 3.7, 1, 0];

/** The first longest run of equal faces in a roll (array of 5 faces): { len, start }. */
export function runOf(dice) {
  let best = 1, bestStart = 0, cur = 1, start = 0;
  for (let i = 1; i < dice.length; i++) {
    if (dice[i] === dice[i - 1]) { cur++; } else { cur = 1; start = i; }
    if (cur > best) { best = cur; bestStart = start; }
  }
  return { len: best, start: bestStart };
}
export const handOf = (dice) => LENGTHS.indexOf(runOf(dice).len);
/** Dice to light: the first longest run (none when there is no run). */
export function scoringAt(dice) {
  const { len, start } = runOf(dice);
  return len < 2 ? [] : Array.from({ length: len }, (_, i) => start + i);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
