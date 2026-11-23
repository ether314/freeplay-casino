// Ace Hunt: one card is drawn from a fresh 52-card deck. An ace (4 of the 52) pays 11.5:1, the stake back as well. Any
// other card loses. Exact return: 4/52 × 12.5 = 96.1538%. Pure functions only, so tools/simulate-acehunt.mjs can check
// every card.
export const PAY = 11.5;
// Player-favoured variant: 12.26:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 12.26;

/** True for an ace. A card is 0..51; rank = card % 13, and rank 12 is the ace. */
export const isAce = (card) => card % 13 === 12;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
