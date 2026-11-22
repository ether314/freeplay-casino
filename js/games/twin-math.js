// Twin Cards: two cards are dealt from a fresh deck. A matching rank (a pair of twos through aces) pays 15.32:1, the stake back
// as well. Otherwise the stake is lost. Exact odds: 156 of the 2,652 ordered pairs match, so the return is
// 156/2652 × 16.32 = 96%. Pure functions only, so tools/simulate-twin.mjs can enumerate every ordered pair.
export const PAY = 15.32;

/** Rank 0 (two) to 12 (ace) for a card 0..51. */
export const rankOf = (card) => card % 13;

/** True when the two cards share a rank. */
export const isTwin = (a, b) => rankOf(a) === rankOf(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
