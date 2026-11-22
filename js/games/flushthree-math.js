// Flush Three: three cards are dealt from a fresh deck. All three the same suit (1,144 of the 22,100 hands) pays 17.55:1 (the stake back
// too). Otherwise the stake is lost. Pure functions only, so tools/simulate-flushthree.mjs can enumerate every three-card hand.
export const PAY = 17.55;

/** Suit index (0 spades, 1 hearts, 2 diamonds, 3 clubs) for a card 0..51. */
export const suitOf = (card) => Math.floor(card / 13);

/** True when all three cards share a suit. */
export const allSameSuit = (a, b, c) => suitOf(a) === suitOf(b) && suitOf(b) === suitOf(c);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
