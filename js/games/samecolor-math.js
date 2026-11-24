// Same Colour Pair: two cards are dealt from a fresh deck. Both red, or both black, pays 0.96:1 (stake back as well).
// Otherwise the stake is lost. Exact odds: 1300 of 2652 ordered pairs match colour, so the return is
// 1300/2652 × (1 + p). Pure functions only, so tools/simulate-samecolor.mjs can enumerate every pair.
export const BOOST_PAY = 1.08;
// Player-favoured variant: 1.08 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 1300 − 1 = 1.0808), so the return is 101.96%.
export const PAY = 0.96; // profit multiple on a win

/** Red for hearts and diamonds (suits 1 and 2), black for spades and clubs. A card is 0..51, suit = floor(card / 13). */
export const isRed = (card) => Math.floor(card / 13) === 1 || Math.floor(card / 13) === 2;

/** True when both cards share a colour. */
export const sameColour = (a, b) => isRed(a) === isRed(b);

/** Units returned on a result for a stake (stake back plus profit on a win). Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
