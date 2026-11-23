// Suit Hunt: pick one suit. One card is drawn from a fresh 52-card deck. If it is your suit (13 of the 52) it pays 2.84:1,
// the stake back as well. Any other card loses. Exact return: 13/52 × 3.84 = 96%. Pure functions only, so
// tools/simulate-suithunt.mjs can check every card for every suit.
export const PAY = 2.84;
// Player-favoured variant: 3.08:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 3.08;
export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];

/** Suit index (0 spades, 1 hearts, 2 diamonds, 3 clubs) for a card 0..51. */
export const suitOf = (card) => Math.floor(card / 13);

/** True when the card is in the chosen suit. */
export const isSuit = (card, suit) => suitOf(card) === suit;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
