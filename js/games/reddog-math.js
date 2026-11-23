// Red Dog: two cards are dealt face up. A pair, or two cards next to each other in rank, pushes (the stake back).
// Otherwise a third card from the other 50 wins if its rank lies strictly between the two, paying by the spread: the number
// of ranks between them, 1 to 11. Ace is high. Return 96.0007%, exact over every deal (tools/simulate-reddog.mjs).
// Player-favored variant: the one-rank-between pay rises to 13.82, for 102.0001%.
import { rankOf } from './cardrun-math.js';

export const PAY = { 1: 8.17, 2: 4, 3: 3, 4: 2, 5: 1.5, 6: 1.2, 7: 1, 8: 0.8, 9: 0.6, 10: 0.4, 11: 0.2 };
export const BOOST_PAY = { ...PAY, 1: 13.82 };

/** Ranks strictly between the first two cards (1 to 11 on a non-push deal). */
export const spreadOf = (a, b) => Math.abs(rankOf(a) - rankOf(b)) - 1;

/** True when the first two cards push: a pair, or next to each other in rank. */
export const pushes = (a, b) => Math.abs(rankOf(a) - rankOf(b)) <= 1;

/** True when the third card lands strictly between the first two in rank. */
export const wins = (a, b, c) => {
  const lo = Math.min(rankOf(a), rankOf(b));
  const hi = Math.max(rankOf(a), rankOf(b));
  return rankOf(c) > lo && rankOf(c) < hi;
};

/** Stake back on a push; stake plus its pay on a win (table keyed by spread); 0 on a loss. */
export function returnFor(stake, a, b, c, table = PAY) {
  if (pushes(a, b)) return stake;
  if (wins(a, b, c)) return Math.round(stake * (1 + table[spreadOf(a, b)]));
  return 0;
}
