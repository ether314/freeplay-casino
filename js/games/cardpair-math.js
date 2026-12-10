// Card Pair Draw: twelve cards (ranks 1 to 6, each in a red and a black) are shuffled and five are drawn: C(12,5) = 792 equally likely hands. The hand pays by its kind: all five of one color (12 hands),
// two pairs (120), no pair and not one color (180) or one pair (480). A card is a number 0 to 11: rank = (n >> 1) + 1, color = n & 1 (0 red, 1 black). A hand is its bit mask (bit n set when card n is
// drawn). Pays are multiples of the stake (stake back inside), exact over all hands (tools/simulate-cardpair.mjs). Pure functions only.
export const DICE = 5;
export const ROLLS = 4096;
export const HANDS_TOTAL = 792;
/** The bands, in the order of COUNTS and the pay tables. */
export const HANDS = ['All one color', 'Two pairs', 'No pair', 'One pair'];
/** Hands by kind, counted in tools/simulate-cardpair.mjs (they add up to 792). */
export const COUNTS = [12, 120, 180, 480];
/** 96.0000%: 12 x 10.36 + 120 x 2.5 + 180 x 0.8 + 480 x 0.4 = 760.32 = 0.96 x 792. */
export const PAYS = [10.36, 2.5, 0.8, 0.4];
/** 102.0000%: 0.96 more on one color and 0.3 more on two pairs (11.52 + 36 = 47.52 more). */
export const BOOST_PAYS = [11.32, 2.8, 0.8, 0.4];
/** Wild, 96.0000%: one pair (480 hands in 792) pays nothing. */
export const WILD_PAYS = [8.36, 4, 1, 0];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [9.32, 4.3, 1, 0];

export const rankOf = (card) => (card >> 1) + 1;
export const colorOf = (card) => card & 1;
/** The five cards of a hand mask, in ascending card number. */
export const rollOf = (mask) => { const out = []; for (let c = 0; c < 12; c++) if ((mask >> c) & 1) out.push(c); return out; };
const rankCounts = (cards) => { const n = new Array(7).fill(0); for (const c of cards) n[rankOf(c)]++; return n; };
export const handOf = (cards) => {
  if (cards.every((c) => colorOf(c) === colorOf(cards[0]))) return 0;
  const pairs = rankCounts(cards).filter((x) => x === 2).length;
  return pairs === 2 ? 1 : pairs === 0 ? 2 : 3;
};
/** Cards to light (positions): all five for one color, the paired cards for pairs, none otherwise. */
export function scoringAt(cards) {
  const h = handOf(cards);
  if (h === 0) return [0, 1, 2, 3, 4];
  const n = rankCounts(cards);
  return cards.map((c, i) => (n[rankOf(c)] === 2 ? i : -1)).filter((i) => i >= 0);
}
export const returnFor = (stake, mask, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(mask))]);
