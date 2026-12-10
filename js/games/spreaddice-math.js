// Spread Dice: four dice are rolled (6^4 = 1,296 equally likely rolls) and the spread, the highest face minus the lowest, pays: 0 (all four alike, 6 rolls), 1 (70), 2 (200), 3 (330), 4 (388) or 5 (302).
// The count for a spread s above 0 is (6 - s) x ((s+1)^4 - 2 s^4 + (s-1)^4). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-spreaddice.mjs).
export const DICE = 4;
export const ROLLS = 1296;
/** The bands, in the order of COUNTS and the pay tables: the spread, 0 to 5. */
export const HANDS = ['Spread 0', 'Spread 1', 'Spread 2', 'Spread 3', 'Spread 4', 'Spread 5'];
/** Rolls by spread, counted in tools/simulate-spreaddice.mjs. */
export const COUNTS = [6, 70, 200, 330, 388, 302];
/** 96.0000%: 6 x 30.51 + 70 x 2 + 200 x 1 + 330 x 0.8 + 388 x 0.75 + 302 x 0.55 = 1,244.16 = 0.96 x 1,296. */
export const PAYS = [30.51, 2, 1, 0.8, 0.75, 0.55];
/** 102.0000%: 0.16 more on spread 0, 0.24 more on spread 1 and 0.3 more on spread 2 (0.96 + 16.8 + 60 = 77.76 more). */
export const BOOST_PAYS = [30.67, 2.24, 1.3, 0.8, 0.75, 0.55];
/** Wild, 96.0000%: a spread of 3 (330 rolls in 1,296) pays nothing. */
export const WILD_PAYS = [38.21, 2, 1, 0, 1, 0.95];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [38.37, 2.24, 1.3, 0, 1, 0.95];

/** The spread of a roll (array of 4 faces): the highest face minus the lowest. */
export const spreadOf = (dice) => Math.max(...dice) - Math.min(...dice);
export const handOf = spreadOf;
/** Dice to light: every die showing the lowest or the highest face (all four when the spread is 0). */
export function scoringAt(dice) {
  const lo = Math.min(...dice), hi = Math.max(...dice);
  return dice.map((d, i) => (d === lo || d === hi ? i : -1)).filter((i) => i >= 0);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
