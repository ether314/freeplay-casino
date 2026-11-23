// Ace or King: one card is drawn from a fresh deck. An ace or a king (eight of the 52 cards) pays 5.24:1 (the stake back too). Anything
// else loses. The return is 8/52 × 6.24 = 96%. Pure functions only, so tools/simulate-aceorking.mjs can check every card.
export const PAY = 5.24;
// Player-favoured variant: 5.63:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 5.63;

/** True for an ace (rank 12) or a king (rank 11). */
export const isAceOrKing = (card) => card % 13 === 12 || card % 13 === 11;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
