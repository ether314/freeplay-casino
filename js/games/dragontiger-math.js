// Dragon Tiger: one card to the Dragon and one to the Tiger; the higher card wins 1:1 on the stake (the stake comes back too).
// Equal ranks tie, and a tie returns half the stake. Each side is one card, so the higher side wins 6 times in 13 (with
// replacement) and ties 1 time in 13: the return is 6/13 × 2 + 1/13 × 0.5 = 96.15%. Player-favoured variant: a win pays
// 1.13 to 1, for 6/13 × 2.13 + 1/13 × 0.5 = 102.15%, the closest two-decimal pay to 102%.
export const PAY = 1;
export const BOOST_PAY = 1.13;

/** Units returned for a stake and an outcome ('win', 'push' or 'lose'). A tie returns half the stake. */
export const returnFor = (stake, outcome, pay = PAY) =>
  outcome === 'win' ? Math.round(stake * (1 + pay)) : outcome === 'push' ? Math.round(stake / 2) : 0;
