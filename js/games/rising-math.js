// Rising Three: three cards are dealt from a fresh deck, one after another. A win needs each card's rank strictly higher than
// the one before it (2 < 3 < … < A). A win pays 5.95:1 (the stake comes back too). Pure functions only, so
// tools/simulate-rising.mjs can enumerate all 132,600 ordered draws.
export const BOOST_PAY = 6.39;
// Player-favoured variant: 6.39 is the closest two-decimal pay to 102% (1.02 × 132600 ÷ 18304 − 1 = 6.3889), so the return is 102.0110%.
export const PAY = 5.95;

/** Rank 0 (two) to 12 (ace) for a card 0..51. */
export const rankOf = (card) => card % 13;

/** True when each card's rank is strictly above the one before. */
export const isRising = (a, b, c) => rankOf(a) < rankOf(b) && rankOf(b) < rankOf(c);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
