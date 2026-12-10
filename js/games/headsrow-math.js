// Heads Row: eight coins are flipped in a row (2^8 = 256 equally likely flips). The longest row of heads side by side pays: none (all tails, 1 flip), 1 (54), 2 (94), 3 (59), 4 (28), 5 (12), 6 (5), 7 (2) or
// 8 (1: all heads). The counts follow the recurrence for strings with no run of k + 1 heads. Pays are multiples of the stake (stake back inside), exact over all flips (tools/simulate-headsrow.mjs).
// A coin is stored as a face of 1 (tails) or 2 (heads) so the screen and the checks share the dice layout. Pure functions only.
export const DICE = 8;
export const ROLLS = 256;
/** The bands, in the order of COUNTS and the pay tables: the longest row of heads, 0 to 8. */
export const HANDS = ['No heads', 'Row of 1', 'Row of 2', 'Row of 3', 'Row of 4', 'Row of 5', 'Row of 6', 'Row of 7', 'Row of 8'];
/** Flips by longest row of heads, counted in tools/simulate-headsrow.mjs. */
export const COUNTS = [1, 54, 94, 59, 28, 12, 5, 2, 1];
/** 96.0000%: 0.3 + 54 x 0.3 + 94 x 0.4 + 59 x 0.8 + 28 x 1.5 + 12 x 3 + 5 x 6 + 2 x 10 + 16.46 = 245.76 = 0.96 x 256. */
export const PAYS = [0.3, 0.3, 0.4, 0.8, 1.5, 3, 6, 10, 16.46];
/** 102.0000%: 0.3 more on a row of 4, 0.2 more on 5 and 4.56 more on 8 (8.4 + 2.4 + 4.56 = 15.36 more). */
export const BOOST_PAYS = [0.3, 0.3, 0.4, 0.8, 1.8, 3.2, 6, 10, 21.02];
/** Wild, 96.0000%: a row of 2 (94 flips in 256) pays nothing. */
export const WILD_PAYS = [0.3, 0.6, 0, 0.9, 2, 3.5, 6, 10, 11.96];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [0.3, 0.6, 0, 0.9, 2.3, 3.7, 6, 10, 16.52];

/** The first longest row of heads (face 2) in a flip (array of 8 faces): { len, start }. */
export function rowOf(coins) {
  let best = 0, bestStart = 0, cur = 0, start = 0;
  for (let i = 0; i < coins.length; i++) {
    if (coins[i] === 2) { if (cur === 0) start = i; cur++; if (cur > best) { best = cur; bestStart = start; } } else cur = 0;
  }
  return { len: best, start: bestStart };
}
export const handOf = (coins) => rowOf(coins).len;
/** Coins to light: the first longest row of heads (none when all are tails). */
export function scoringAt(coins) {
  const { len, start } = rowOf(coins);
  return Array.from({ length: len }, (_, i) => start + i);
}
/** The flip number n (0 to 255): bit i is coin i, 1 for heads. */
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => ((n >> i) & 1) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
