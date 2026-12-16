// Next Card: a card from a four-rank deck (ranks 1 to 4, each equally likely and put back) is turned face up. The player then calls the next card: higher, lower or the same rank.
// With the first card at rank r, "higher" wins on 4 - r of the 4 next ranks, "lower" on r - 1 and "same" on 1. A call that wins on c of the 4 next ranks pays 3.84 / c: 3.84x for c = 1, 1.92x for c = 2 and
// 1.28x for c = 3, exact hundredths, so every call at every first card returns exactly 96.0000% (Boost 4.08 / c: 4.08x, 2.04x, 1.36x, 102.0000%). A call that cannot win (c = 0) is not offered.
// Outcomes are numbered n = first rank (0 to 3) + 4 x next rank (0 to 3), 16 in all. Pays are multiples of the stake (stake back inside), exact over the 4 next ranks for every call
// at every first card (tools/simulate-nextcard.mjs). Pure functions only.
export const RANKS = 4;
export const OUTCOMES = 16;
export const CALLS = ['Higher', 'Lower', 'Same'];
/** Pay by the number of next ranks that win: index c (1 to 3). 96.0000%: c / 4 x 3.84 / c = 0.96. */
export const PAY_BY_WINS = [0, 3.84, 1.92, 1.28];
/** Boost, 102.0000%: 4.08 / c = 4.08, 2.04, 1.36. */
export const BOOST_BY_WINS = [0, 4.08, 2.04, 1.36];
/** The first rank (0 to 3) and the next rank (0 to 3) of an outcome. */
export const ranksOf = (n) => ({ first: n % RANKS, next: Math.floor(n / RANKS) });
/** How many of the four next ranks win a call (0 higher, 1 lower, 2 same) after a first rank. */
export const winsFor = (first, call) => (call === 0 ? RANKS - 1 - first : call === 1 ? first : 1);
/** Whether a call wins for a first and a next rank. */
export const calls = (first, next, call) => (call === 0 ? next > first : call === 1 ? next < first : next === first);
/** The calls on offer after a first rank: those that can win. */
export const offered = (first) => [0, 1, 2].filter((c) => winsFor(first, c) > 0);
/** Pay for a call after a first rank. */
export const payFor = (first, call, table = PAY_BY_WINS) => table[winsFor(first, call)];
/** Units returned for a stake, the outcome and the call. */
export const returnFor = (stake, n, call, table = PAY_BY_WINS) => {
  const { first, next } = ranksOf(n);
  return calls(first, next, call) ? Math.round(stake * payFor(first, call, table)) : 0;
};
