// Blackjack rules with no DOM, shared by the table (js/games/blackjack.js) and tools/simulate-blackjack.mjs.
// Six decks. Each hand is dealt from a fresh, shuffled six-deck shoe. The dealer checks for blackjack under an ace or a ten,
// and stands on all 17s (a soft 17 included). A natural pays NATURAL_PAY to 1 (3 to 2 on the base), a tie pushes, and a
// double takes one more card on any two cards. No split, insurance or surrender.
//
// Ranks are indexes 0 to 12: A, 2 to 10, J, Q, K. An ace counts 1 in `hard`; `totalOf` counts one ace as 11 when that does
// not bust the hand.
export const DECKS = 6;
export const RANK_VALUE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10];
/** The base natural pays 3 to 2. */
export const BASE_NATURAL_PAY = 1.5;
/** The boost: naturals pay 2.20 to 1 (the closest two-decimal pay to a 102% return under the suggested play; see tools/simulate-blackjack.mjs). */
export const BOOST_NATURAL_PAY = 2.2;

/** The best total of a hand with `hard` (aces as 1) and `aces` aces, and whether that total is soft. */
export function totalOf(hard, aces) {
  const soft = aces > 0 && hard + 10 <= 21;
  return { total: soft ? hard + 10 : hard, soft };
}

/**
 * The suggested play that the published return is measured on. It is a simple chart, not a claim of perfect play:
 * double on 11 (and on 10 and 9 against weak dealer cards) with two cards, hit below 13, stand on 17 and over, and
 * stand on 13 to 16 against a dealer 2 to 6. `up` is the dealer's up card value (1 = ace), and `cards` the player's count.
 */
export function suggestedAction(total, soft, cards, up) {
  const dv = up === 1 ? 11 : up;
  const two = cards === 2;
  if (soft) {
    if (total >= 19) return 'stand';
    if (total === 18) {
      if (two && dv >= 3 && dv <= 6) return 'double';
      return dv === 2 || dv === 7 || dv === 8 ? 'stand' : 'hit';
    }
    if (total === 17) return two && dv >= 3 && dv <= 6 ? 'double' : 'hit';
    if (total === 15 || total === 16) return two && dv >= 4 && dv <= 6 ? 'double' : 'hit';
    if (total === 13 || total === 14) return two && dv >= 5 && dv <= 6 ? 'double' : 'hit';
    return 'hit';
  }
  if (total >= 17) return 'stand';
  if (total >= 13) return dv >= 2 && dv <= 6 ? 'stand' : 'hit';
  if (total === 12) return dv >= 4 && dv <= 6 ? 'stand' : 'hit';
  if (total === 11) return two ? 'double' : 'hit';
  if (total === 10) return two && dv <= 9 ? 'double' : 'hit';
  if (total === 9) return two && dv >= 3 && dv <= 6 ? 'double' : 'hit';
  return 'hit';
}
