// Pick a Suit: choose one suit, then draw two cards from a fresh deck. If both cards are your suit (78 of the 1,326 pairs,
// 1 in 17) it pays 15.32:1 (the stake back too). Anything else loses. The return is 78/1326 × 16.32 = 96.00%, exact.
// Player-favoured variant: 16.34:1, for 78/1326 × 17.34 = 102.00% exactly.
// Cards are numbered 0..51: suit = floor(card / 13) (0 spades, 1 hearts, 2 diamonds, 3 clubs). Pure functions only.
export const PAY = 15.32;
export const BOOST_PAY = 16.34;

/** Suit of a card (0 spades, 1 hearts, 2 diamonds, 3 clubs). */
export const suitOf = (card) => Math.floor(card / 13);

/** True when both cards are the chosen suit. */
export const bothSuit = (suit, a, b) => suitOf(a) === suit && suitOf(b) === suit;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
