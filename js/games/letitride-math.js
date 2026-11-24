// Let It Ride: three equal bets are placed. Three cards are dealt face up to you, then two community cards are turned up one at a
// time. After the third card you may withdraw the first bet, and after the fourth card the second bet; the third bet always
// stays. The best five-card hand (your three cards and the two community cards) pays every bet that stayed. A withdrawn bet
// comes back in full. Pure functions only, so tools/simulate-letitride.mjs can enumerate every deal.
// A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13).

export const TEN = 8; // rank index of the ten; a pair pays only when it is tens or better
export const BETS = 3;
// The boost: a pair of tens or better pays 1.5 to 1 (the closest two-decimal pay to 102%, 101.9903%; tools/simulate-letitride.mjs).
export const BOOST_PAIR = 1.5;

/**
 * Profit multiple for each hand (the stake back comes on a win as well). The table is the usual Let It Ride table:
 * royal flush 1000 to 1, straight flush 200, four of a kind 50, full house 11, flush 8, straight 5, three of a kind 3,
 * two pair 2, and a pair of tens or better 1. Everything else loses.
 */
export const PAY = { ROYAL: 1000, STRAIGHT_FLUSH: 200, QUADS: 50, FULL: 11, FLUSH: 8, STRAIGHT: 5, TRIPS: 3, TWO_PAIR: 2, PAIR: 1, LOSE: 0 };

export const BOOST_PAY = { ...PAY, PAIR: BOOST_PAIR };

/** The name of the best five-card hand, from five card numbers. */
export const HAND_NAME = {
  ROYAL: 'Royal flush',
  STRAIGHT_FLUSH: 'Straight flush',
  QUADS: 'Four of a kind',
  FULL: 'Full house',
  FLUSH: 'Flush',
  STRAIGHT: 'Straight',
  TRIPS: 'Three of a kind',
  TWO_PAIR: 'Two pair',
  PAIR: 'Pair of tens or better',
  LOSE: 'No qualifying hand',
};

/** The key of the best five-card hand, from five card numbers (a key of PAY). */
export function handKey(cards) {
  const ranks = cards.map((c) => c % 13).sort((a, b) => a - b);
  const flush = cards.every((c) => Math.floor(c / 13) === Math.floor(cards[0] / 13));
  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const shape = groups.map((g) => g[1]).join('');
  const wheel = ranks.join() === '0,1,2,3,12';
  const straight = counts.size === 5 && (ranks[4] - ranks[0] === 4 || wheel);
  if (straight && flush) return ranks[4] === 12 && !wheel ? 'ROYAL' : 'STRAIGHT_FLUSH';
  if (shape === '41') return 'QUADS';
  if (shape === '32') return 'FULL';
  if (flush) return 'FLUSH';
  if (straight) return 'STRAIGHT';
  if (shape === '311') return 'TRIPS';
  if (shape === '221') return 'TWO_PAIR';
  if (shape === '2111' && groups[0][0] >= TEN) return 'PAIR';
  return 'LOSE';
}

/** The profit multiple for the best five-card hand, from a pay table (the base PAY, or BOOST_PAY). */
export const handPay = (cards, table = PAY) => table[handKey(cards)];

const ranksOf = (cards) => cards.map((c) => c % 13);
const suitsOf = (cards) => cards.map((c) => Math.floor(c / 13));

/** True when some rank appears twice and that pair is tens or better. */
export function pairOfTensOrBetter(cards) {
  const counts = new Map();
  for (const r of ranksOf(cards)) counts.set(r, (counts.get(r) || 0) + 1);
  return [...counts.entries()].some(([r, n]) => n >= 2 && r >= TEN);
}

/**
 * The suggested strategy, the one the return is quoted under. After the first three cards, the first bet stays if they hold a
 * pair of tens or better, or all three are one suit (a flush draw).
 */
export function ridesFirst(cards3) {
  return pairOfTensOrBetter(cards3) || suitsOf(cards3).every((s) => s === suitsOf(cards3)[0]);
}

/**
 * After the fourth card, the second bet stays if the four cards hold a pair of tens or better, are all one suit, or hold four
 * different ranks within a span of five (a straight draw).
 */
export function ridesSecond(cards4) {
  if (pairOfTensOrBetter(cards4)) return true;
  if (suitsOf(cards4).every((s) => s === suitsOf(cards4)[0])) return true;
  const r = ranksOf(cards4);
  return new Set(r).size === 4 && Math.max(...r) - Math.min(...r) <= 4;
}

/**
 * Units returned for one deal: a stay pays its hand (stake back plus the profit, or nothing on a loss), a withdrawal returns
 * the stake. `first` and `second` say whether those bets stayed; the third bet always stays.
 */
export function returnUnits(pay, first, second) {
  const hand = pay === PAY.LOSE ? 0 : pay + 1;
  return (first ? hand : 1) + (second ? hand : 1) + hand;
}
