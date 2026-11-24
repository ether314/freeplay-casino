// Same Suit: two cards are dealt from a fresh deck. If they share a suit, the bet pays 3.08:1 (the stake comes back too). Otherwise
// it loses. Of the 51 cards left after the first, 12 match its suit, so the return is 12/51 × 4.08 = 96%. Pure functions only, so
// tools/simulate-samesuit.mjs can enumerate all 2,652 ordered pairs.
export const PAY = 3.08;
// Player-favoured variant: 3.34 is the closest two-decimal pay to 102% (1.02 × 51 ÷ 12 − 1 = 3.335, a tie between 3.33 and 3.34; the higher one is taken), so the return is 102.1176%.
export const BOOST_PAY = 3.34;

/** Suit index (0 spades, 1 hearts, 2 diamonds, 3 clubs) for a card 0..51. */
export const suitOf = (card) => Math.floor(card / 13);

/** True when both cards share a suit. */
export const sameSuit = (a, b) => suitOf(a) === suitOf(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
