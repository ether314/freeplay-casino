// Second Highest: four dice are rolled (6^4 = 1,296 equally likely rolls) and the second highest face pays (two sixes make the second highest a 6; a 6 and a 5 on top make it a 5). A second highest of
// 1 happens in 21 rolls, 2 in 123, 3 in 261, 4 in 363, 5 in 357 and 6 in 171: the rolls with a second highest of at most k have at most one die above k, k^4 + 4 k^3 (6 - k). Pays are multiples of the
// stake (stake back inside), exact over all rolls (tools/simulate-secondhigh.mjs). Pure functions only.
export const DICE = 4;
export const ROLLS = 1296;
/** The bands, in the order of COUNTS and the pay tables: the second highest face, 1 to 6. */
export const HANDS = ['Second highest 1', 'Second highest 2', 'Second highest 3', 'Second highest 4', 'Second highest 5', 'Second highest 6'];
/** Rolls by second highest face, counted in tools/simulate-secondhigh.mjs. */
export const COUNTS = [21, 123, 261, 363, 357, 171];
/** 96.0000%: 21 x 8 + 123 x 2.2 + 261 x 0.8 + 363 x 0.7 + 357 x 0.5 + 171 x 0.96 = 1,244.16 = 0.96 x 1,296. */
export const PAYS = [8, 2.2, 0.8, 0.7, 0.5, 0.96];
/** 102.0000%: 0.01 more on a second highest of 1, 0.1 more on 2 and 0.25 more on 3 (0.21 + 12.3 + 65.25 = 77.76 more). */
export const BOOST_PAYS = [8.01, 2.3, 1.05, 0.7, 0.5, 0.96];
/** Wild, 96.0000%: a second highest of 4 (363 rolls in 1,296) pays nothing. */
export const WILD_PAYS = [8, 2.2, 1, 0, 0.85, 1.41];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [8.01, 2.3, 1.25, 0, 0.85, 1.41];

/** The second highest face of a roll (array of 4 faces): the second entry of the faces in falling order. */
export const secondOf = (dice) => dice.slice().sort((a, b) => b - a)[1];
export const handOf = (dice) => secondOf(dice) - 1;
/** Dice to light: the dice showing the second highest face, and the die or dice above it. */
export function scoringAt(dice) {
  const s = secondOf(dice);
  const top = Math.max(...dice);
  return dice.map((d, i) => (d === s || d === top ? i : -1)).filter((i) => i >= 0);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
