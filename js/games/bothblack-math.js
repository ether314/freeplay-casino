// Both Black: two cards are dealt from a fresh deck. Both black (spades or clubs) pays 2.92:1 (the stake back too). Anything else loses.
// Of the 2,652 ordered pairs, 650 are both black, so the return is 650/2652 × 3.92 = 96.08%. Pure functions only, so
// tools/simulate-bothblack.mjs can enumerate every ordered pair.
export const BOOST_PAY = 3.16;
// Player-favoured variant: 3.16 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 650 − 1 = 3.1616), so the return is 101.9608%.
export const PAY = 2.92;

/** True for a black card (spades or clubs). A card is 0..51, suit = floor(card / 13). */
export const isBlack = (card) => Math.floor(card / 13) === 0 || Math.floor(card / 13) === 3;

/** True when both cards are black. */
export const bothBlack = (a, b) => isBlack(a) && isBlack(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
