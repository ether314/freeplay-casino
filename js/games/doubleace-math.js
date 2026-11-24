// Double Ace: two cards are dealt from a fresh deck. Both aces (twelve of the 2,652 ordered pairs) pay 211.16:1 (the stake back too).
// Otherwise the stake is lost. The return is 12/2652 × 212.16 = 96%. Pure functions only, so tools/simulate-doubleace.mjs can
// enumerate every ordered pair.
export const BOOST_PAY = 224.42; // 1.02 × 17 or 1.02 × 221 minus one, so the boost returns 102.0000% exactly
export const PAY = 211.16;

/** True for an ace. A card is 0..51; rank 12 is the ace. */
export const isAce = (card) => card % 13 === 12;

/** True when both cards are aces. */
export const bothAces = (a, b) => isAce(a) && isAce(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
