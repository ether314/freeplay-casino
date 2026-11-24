// Thirteen: two cards are dealt from a fresh deck. Their values add up to 13 (ace is 1, two to ten face value, jack 11, queen 12,
// king 13) pays 12.26:1, the stake back too. Otherwise the stake is lost. 192 of the 2,652 ordered pairs sum to 13, so the return
// is 192/2652 × 13.26 = 96.00%. Pure functions only, so tools/simulate-thirteen.mjs can enumerate every ordered pair.
export const BOOST_PAY = 13.09;
// Player-favoured variant: 13.09 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 192 − 1 = 13.0888), so the return is 102.0090%.
export const PAY = 12.26;

/** Value of a card 0..51: ace 1, two to king 2 to 13 (rank 0 = two, rank 12 = ace). */
export const valueOf = (card) => {
  const r = card % 13;
  return r === 12 ? 1 : r + 2;
};

/** True when the two cards' values sum to 13. */
export const sumsToThirteen = (a, b) => valueOf(a) + valueOf(b) === 13;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
