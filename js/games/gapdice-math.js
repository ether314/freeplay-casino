// Gap Dice: four dice are rolled (6^4 = 1,296 equally likely rolls) and put in order from the lowest to the highest face. The biggest gap between neighbors in that order pays: 0 (all four dice alike,
// 6 rolls), 1 (286), 2 (560), 3 (330), 4 (100) or 5 (14: only 1s and 6s, both present). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-gapdice.mjs).
export const DICE = 4;
export const ROLLS = 1296;
/** The bands, in the order of COUNTS and the pay tables: the biggest gap, 0 to 5. */
export const HANDS = ['Biggest gap 0', 'Biggest gap 1', 'Biggest gap 2', 'Biggest gap 3', 'Biggest gap 4', 'Biggest gap 5'];
/** Rolls by biggest gap, counted in tools/simulate-gapdice.mjs. */
export const COUNTS = [6, 286, 560, 330, 100, 14];
/** 96.0000%: 6 x 18.06 + 286 x 0.3 + 560 x 0.5 + 330 x 1 + 100 x 3 + 14 x 10 = 1,244.16 = 0.96 x 1,296. */
export const PAYS = [18.06, 0.3, 0.5, 1, 3, 10];
/** 102.0000%: 2.11 more on gap 0, 0.1 more on gap 3, 0.3 more on gap 4 and 0.15 more on gap 5 (12.66 + 33 + 30 + 2.1 = 77.76 more). */
export const BOOST_PAYS = [20.17, 0.3, 0.5, 1.1, 3.3, 10.15];
/** Wild, 96.0000%: a biggest gap of 2 (560 rolls in 1,296) pays nothing. */
export const WILD_PAYS = [6.26, 0.6, 0, 1.5, 4, 10];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [8.37, 0.6, 0, 1.6, 4.3, 10.15];

/** The biggest gap between neighbors of the sorted faces, and the two faces on each side of the first biggest gap: { gap, lo, hi }. */
export function gapOf(dice) {
  const s = dice.slice().sort((a, b) => a - b);
  let gap = 0, lo = s[0], hi = s[0];
  for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > gap) { gap = s[i] - s[i - 1]; lo = s[i - 1]; hi = s[i]; }
  return { gap, lo, hi };
}
export const handOf = (dice) => gapOf(dice).gap;
/** Dice to light: every die showing a face on either side of the biggest gap (all four when the gap is 0). */
export function scoringAt(dice) {
  const { gap, lo, hi } = gapOf(dice);
  return dice.map((d, i) => (gap === 0 || d === lo || d === hi ? i : -1)).filter((i) => i >= 0);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
