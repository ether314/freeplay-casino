// 21 Plus Three: your two cards and the dealer's up card make a three-card poker hand, which pays. A straight flush pays
// 40 to 1, three of a kind 30 to 1, a straight 9.16 to 1 and a flush 5 to 1. A pair returns the stake; any other hand loses.
// Return 95.9964%, exact over all 132,600 deals (tools/simulate-plus3.mjs). Player-favored variant: the straight pays 11 to 1,
// for 101.9910%. The hand ranking is the one Three Card Poker uses (js/games/tcp-rules.js).
import { scoreHand, handCategory, CAT } from './tcp-rules.js';

export const PAY = { straightFlush: 40, trips: 30, straight: 9.16, flush: 5 };
export const BOOST_PAY = { ...PAY, straight: 11 };

export const NAMES = {
  straightFlush: 'Straight flush',
  trips: 'Three of a kind',
  straight: 'Straight',
  flush: 'Flush',
  pair: 'Pair',
  high: 'High card',
};

/** The hand's category name for three cards (a, b, c are card ids 0..51). */
export function categoryOf(a, b, c) {
  const score = handCategory(scoreHand([a, b, c]));
  return Object.keys(CAT).find((k) => CAT[k] === score);
}

/** Stake back on a pair; stake plus its pay on a paying hand; 0 otherwise. */
export function returnFor(stake, a, b, c, table = PAY) {
  const cat = categoryOf(a, b, c);
  if (cat === 'pair') return stake;
  if (cat in table) return Math.round(stake * (1 + table[cat]));
  return 0;
}
