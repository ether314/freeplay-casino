// Ladder Rungs: five dice are rolled in order (6^5 = 7,776 equally likely rolls). A climb is a run of dice side by side that each show a higher face than the one before; the longest climb pays:
// five dice (6 rolls), four (168), three (1,806), two (5,544) or no climb at all (252). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-ladderrungs.mjs).
export const DICE = 5;
export const ROLLS = 7776;
/** The bands, in the order of COUNTS and the pay tables: longest climb 5, 4, 3, 2, then none. */
export const HANDS = ['Climb of five', 'Climb of four', 'Climb of three', 'Climb of two', 'No climb'];
export const LENGTHS = [5, 4, 3, 2, 1];
/** Rolls by band, counted in tools/simulate-ladderrungs.mjs. */
export const COUNTS = [6, 168, 1806, 5544, 252];
/** 96.0000%: 6 x 198.36 + 168 x 5 + 1,806 x 1 + 5,544 x 0.6 + 252 x 1.2 = 7,464.96 = 0.96 x 7,776. */
export const PAYS = [198.36, 5, 1, 0.6, 1.2];
/** 102.0000%: 0.76 more on a climb of five, 0.6 on four and 0.2 on three (6 x 0.76 + 168 x 0.6 + 1,806 x 0.2 = 466.56). */
export const BOOST_PAYS = [199.12, 5.6, 1.2, 0.6, 1.2];
/** Wild, 96.0000%: a climb of two pays nothing. */
export const WILD_PAYS = [199.76, 5, 2.6, 0, 2.9];
/** Boost Wild, 102.0000%. */
export const BOOST_WILD_PAYS = [200.52, 5.6, 2.8, 0, 2.9];

/** The first longest climb of a roll (array of 5 faces): { len, start }. */
export function climbOf(dice) {
  let best = 1, bestStart = 0, cur = 1, start = 0;
  for (let i = 1; i < dice.length; i++) {
    if (dice[i] > dice[i - 1]) { cur++; } else { cur = 1; start = i; }
    if (cur > best) { best = cur; bestStart = start; }
  }
  return { len: best, start: bestStart };
}
export const handOf = (dice) => LENGTHS.indexOf(climbOf(dice).len);
/** Dice to light: the first longest climb (none when there is no climb). */
export function scoringAt(dice) {
  const { len, start } = climbOf(dice);
  return len < 2 ? [] : Array.from({ length: len }, (_, i) => start + i);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
